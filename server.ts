import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser limit and configurations
  app.use(express.json());

  // API Proxy Endpoint for Notion Database Synchronization
  app.post("/api/notion/sync", async (req, res) => {
    const { token, databaseId } = req.body;

    if (!token || !databaseId) {
      return res.status(400).json({
        success: false,
        error: "Missing Notion Token or Database ID in request body.",
      });
    }

    try {
      console.log(`Querying Notion database: ${databaseId}...`);
      
      const notionResponse = await fetch(
        `https://api.notion.com/v1/databases/${databaseId}/query`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Notion-Version": "2022-06-28",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            page_size: 100, // Fetch top 100 elements
          }),
        }
      );

      if (!notionResponse.ok) {
        const errorText = await notionResponse.text();
        console.error("Notion API Error response:", errorText);
        return res.status(notionResponse.status).json({
          success: false,
          error: `Notion API replied with ${notionResponse.status}: ${errorText || "Unknown status"}`,
        });
      }

      const rawData = await notionResponse.json() as any;
      const results = rawData.results || [];
      
      // Extremely robust property parser to accommodate various field namings
      const parsedItems = results.map((page: any) => {
        const props = page.properties || {};
        const itemId = page.id;

        // 1. Parse TITLE/NAME (looking for common titles keys)
        let name = "Untitled Record";
        for (const key of Object.keys(props)) {
          if (props[key].type === "title") {
            const titleArr = props[key].title || [];
            if (titleArr.length > 0) {
              name = titleArr.map((t: any) => t.plain_text).join(" ");
            }
            break;
          }
        }
        // Fallback for title
        if (name === "Untitled Record") {
          for (const key of Object.keys(props)) {
            if (key.toLowerCase() === "name" || key.toLowerCase() === "title") {
              const textArr = props[key].rich_text || [];
              if (textArr.length > 0) {
                name = textArr.map((t: any) => t.plain_text).join(" ");
              }
            }
          }
        }

        // Helper to extract numeric value
        const getNumber = (propName: string): number | null => {
          const prop = props[propName] || props[Object.keys(props).find(k => k.toLowerCase() === propName.toLowerCase()) || ""];
          if (!prop) return null;
          if (prop.type === "number") return prop.number;
          if (prop.type === "rich_text" || prop.type === "title") {
            const txt = prop.rich_text?.map((t: any) => t.plain_text).join("") || prop.title?.map((t: any) => t.plain_text).join("") || "";
            const num = parseFloat(txt.replace(/[^0-9.-]/g, ""));
            return isNaN(num) ? null : num;
          }
          return null;
        };

        // Helper to extract text value
        const getString = (propName: string): string | null => {
          const prop = props[propName] || props[Object.keys(props).find(k => k.toLowerCase() === propName.toLowerCase()) || ""];
          if (!prop) return null;
          if (prop.type === "select") return prop.select?.name || null;
          if (prop.type === "multi_select") return prop.multi_select?.[0]?.name || null;
          if (prop.type === "rich_text") return prop.rich_text?.map((t: any) => t.plain_text).join("") || null;
          return null;
        };

        // Helper to extract date value
        const getDate = (propName: string): string | null => {
          const prop = props[propName] || props[Object.keys(props).find(k => k.toLowerCase() === propName.toLowerCase()) || ""];
          if (!prop) return null;
          if (prop.type === "date" && prop.date) return prop.date.start;
          if (prop.type === "created_time") return prop.created_time;
          return null;
        };

        // Extract key parameters
        const amount = getNumber("amount") ?? getNumber("value") ?? 0;
        const targetAmount = getNumber("target") ?? getNumber("targetamount") ?? getNumber("target_amount") ?? null;
        const typeRaw = getString("type") ?? "spending";
        const category = getString("category") ?? getString("tags") ?? "General";
        const dateValue = getDate("date") ?? page.created_time.split("T")[0];

        // Map database-friendly types to normalized types
        let normalizedType: "earning" | "spending" | "saving" | "saving-goal" | "buying-goal" = "spending";
        const typeLower = typeRaw.toLowerCase().trim();
        if (typeLower.includes("earning") || typeLower.includes("income") || typeLower.includes("earn")) {
          normalizedType = "earning";
        } else if (typeLower.includes("saving-goal") || typeLower.includes("savings goal") || typeLower.includes("saving goal")) {
          normalizedType = "saving-goal";
        } else if (typeLower.includes("buying-goal") || typeLower.includes("buying goal") || typeLower.includes("purchase goal")) {
          normalizedType = "buying-goal";
        } else if (typeLower.includes("saving") || typeLower.includes("savings")) {
          normalizedType = "saving";
        } else {
          normalizedType = "spending";
        }

        return {
          id: itemId,
          name,
          type: normalizedType,
          amount,
          targetAmount,
          category,
          date: dateValue,
        };
      });

      console.log(`Success: parsed ${parsedItems.length} items from Notion.`);
      return res.json({
        success: true,
        items: parsedItems,
        timestamp: new Date().toISOString(),
      });

    } catch (err: any) {
      console.error("Server synchronization error:", err);
      return res.status(500).json({
        success: false,
        error: err.message || "Failed to communicate with Notion API.",
      });
    }
  });

  // Vite Integration: Serve assets / mount compiler middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Premium Finance Tracker Server active at http://0.0.0.0:${PORT}`);
  });
}

startServer();
