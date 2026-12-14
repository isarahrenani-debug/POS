import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

// Auth Middleware
const authMiddleware = async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader) {
    return c.json({ error: 'Missing Authorization header' }, 401);
  }
  
  const token = authHeader.replace('Bearer ', '');
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    console.error("Auth error:", error);
    return c.json({ error: 'Unauthorized' }, 401);
  }

  c.set('user', user);
  await next();
};

// Health check
app.get("/make-server-a21d30c5/health", (c) => {
  return c.json({ status: "ok" });
});

// Signup Route (Admin function)
app.post("/make-server-a21d30c5/signup", async (c) => {
  try {
    const { email, password, name, role } = await c.req.json();
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Automatically confirm the user's email since an email server hasn't been configured.
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role: role || 'Cashier' },
      email_confirm: true
    });

    if (error) {
      console.error("Signup error:", error);
      return c.json({ error: error.message }, 400);
    }
    return c.json(data);
  } catch (e) {
    return c.json({ error: e.message }, 500);
  }
});

// Products Routes
app.get("/make-server-a21d30c5/products", async (c) => {
  try {
    const products = await kv.getByPrefix("product:");
    return c.json(products);
  } catch (e) {
    return c.json({ error: e.message }, 500);
  }
});

app.post("/make-server-a21d30c5/products", authMiddleware, async (c) => {
  try {
    const product = await c.req.json();
    if (!product.id) product.id = crypto.randomUUID();
    
    // Validate required fields
    if (!product.name || !product.price) {
      return c.json({ error: "Name and price are required" }, 400);
    }

    await kv.set(`product:${product.id}`, product);
    return c.json(product);
  } catch (e) {
    return c.json({ error: e.message }, 500);
  }
});

// Sales Routes
app.post("/make-server-a21d30c5/sales", authMiddleware, async (c) => {
  try {
    const sale = await c.req.json();
    sale.id = crypto.randomUUID();
    sale.timestamp = new Date().toISOString();
    
    const user = c.get('user');
    sale.userId = user.id;
    sale.userName = user.user_metadata?.name || 'Unknown';

    // Record sale
    await kv.set(`sale:${sale.id}`, sale);
    
    // Update inventory (Basic implementation, non-transactional)
    if (sale.items && Array.isArray(sale.items)) {
      for (const item of sale.items) {
        if (item.productId) {
          const product = await kv.get(`product:${item.productId}`);
          if (product) {
            product.stock = Math.max(0, (product.stock || 0) - (item.quantity || 1));
            await kv.set(`product:${item.productId}`, product);
          }
        }
      }
    }
    
    return c.json(sale);
  } catch (e) {
    console.error("Sale error:", e);
    return c.json({ error: e.message }, 500);
  }
});

// Analytics Route
app.get("/make-server-a21d30c5/analytics", authMiddleware, async (c) => {
  try {
    const sales = await kv.getByPrefix("sale:");
    const products = await kv.getByPrefix("product:");
    
    // Calculate simple stats
    const totalRevenue = sales.reduce((sum, sale) => sum + (sale.total || 0), 0);
    const totalSales = sales.length;
    const lowStockCount = products.filter(p => (p.stock || 0) <= (p.reorderThreshold || 5)).length;
    
    // Get recent activity
    const recentSales = sales
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10);

    return c.json({
      totalRevenue,
      totalSales,
      lowStockCount,
      recentSales
    });
  } catch (e) {
    return c.json({ error: e.message }, 500);
  }
});

Deno.serve(app.fetch);
