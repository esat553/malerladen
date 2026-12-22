import {
  createClient,
  type SupabaseClient,
  type User,
} from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const publishableKey = getKey("SUPABASE_PUBLISHABLE_KEYS", [
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
]);
const secretKey = getKey("SUPABASE_SECRET_KEYS", [
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
]);
const imageBucket = "malerimages";
const maxImageBytes = 5 * 1024 * 1024;
const allowedImageTypes: Record<string, string> = {
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

class InputError extends Error {}

if (!supabaseUrl || !publishableKey || !secretKey) {
  throw new Error("Supabase URL, publishable key and secret key are required");
}

const adminClient = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

function getKey(keySetName: string, fallbackNames: string[]): string | null {
  const keySetValue = Deno.env.get(keySetName);
  if (keySetValue) {
    const keySet = JSON.parse(keySetValue);
    if (typeof keySet.default === "string") {
      return keySet.default;
    }
  }

  for (const name of fallbackNames) {
    const value = Deno.env.get(name);
    if (value) {
      return value;
    }
  }

  return null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: corsHeaders });
}

function toProduct(row: Record<string, unknown>, client: SupabaseClient) {
  const storedPath = typeof row.image_path === "string" ? row.image_path : null;
  const imagePath = storedPath && !storedPath.startsWith("blob:")
    ? storedPath
    : null;
  const imageUrl = imagePath
    ? imagePath.startsWith("https://")
      ? imagePath
      : client.storage.from(imageBucket).getPublicUrl(imagePath).data.publicUrl
    : null;

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    stock: row.stock,
    imagePath: imageUrl,
  };
}

async function authenticate(request: Request): Promise<User | Response> {
  const authorization = request.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return jsonResponse({ message: "Authentication required" }, 401);
  }

  const authClient = createClient(supabaseUrl!, publishableKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) {
    return jsonResponse({ message: "Invalid or expired token" }, 401);
  }

  return data.user;
}

function parseProductPath(request: Request): string | null {
  const parts = new URL(request.url).pathname.split("/").filter(Boolean);
  const functionIndex = parts.lastIndexOf("products");
  return functionIndex >= 0 ? parts[functionIndex + 1] ?? null : null;
}

async function readProductInput(request: Request) {
  let name: unknown;
  let description: unknown;
  let price: unknown;
  let image: File | null = null;

  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    const formData = await request.formData();
    name = formData.get("name");
    description = formData.get("description");
    price = formData.get("price");
    const imageEntry = formData.get("image");
    if (imageEntry instanceof File) {
      image = imageEntry;
    } else if (imageEntry !== null) {
      throw new InputError("Image upload must be a file");
    }
  } else {
    try {
      ({ name, description, price } = await request.json());
    } catch {
      throw new InputError("Request body must contain valid JSON");
    }
  }

  const numericPrice = Number(price);
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof description !== "string" ||
    !description.trim() ||
    (typeof price === "string" && !price.trim()) ||
    !Number.isFinite(numericPrice) ||
    numericPrice < 0
  ) {
    throw new InputError(
      "Name, description and a non-negative price are required",
    );
  }

  if (image && (!allowedImageTypes[image.type] || image.size > maxImageBytes)) {
    throw new InputError(
      "Image must be PNG, JPEG, GIF or WebP and at most 5 MB",
    );
  }

  return {
    product: {
      name: name.trim(),
      description: description.trim(),
      price: numericPrice,
    },
    image,
  };
}

async function uploadImage(
  client: SupabaseClient,
  userId: string,
  image: File,
): Promise<string> {
  const extension = allowedImageTypes[image.type];
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage.from(imageBucket).upload(path, image, {
    cacheControl: "3600",
    contentType: image.type,
    upsert: false,
  });

  if (error) {
    throw error;
  }

  return path;
}

async function removeImage(client: SupabaseClient, imagePath: unknown) {
  if (
    typeof imagePath !== "string" || !imagePath || imagePath.includes("://")
  ) {
    return;
  }

  const { error } = await client.storage.from(imageBucket).remove([imagePath]);
  if (error) {
    throw error;
  }
}

async function handleRequest(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const productId = parseProductPath(request);
  if (productId && !/^\d+$/.test(productId)) {
    return jsonResponse({ message: "Invalid product id" }, 400);
  }

  if (request.method === "GET" && !productId) {
    const { data, error } = await adminClient.from("products").select("*");
    if (error) {
      console.error("Unable to list products:", error);
      return jsonResponse({ error: "Database request failed" }, 500);
    }
    return jsonResponse(data.map((row) => toProduct(row, adminClient)));
  }

  const user = await authenticate(request);
  if (user instanceof Response) {
    return user;
  }

  if (request.method === "POST" && !productId) {
    const { product, image } = await readProductInput(request);
    let imagePath: string | null = null;
    if (image) {
      imagePath = await uploadImage(adminClient, user.id, image);
    }

    const { data, error } = await adminClient
      .from("products")
      .insert({ ...product, image_path: imagePath })
      .select("*")
      .single();

    if (error) {
      if (imagePath) {
        await removeImage(adminClient, imagePath);
      }
      console.error("Unable to create product:", error);
      return jsonResponse({ error: "Unable to create product" }, 400);
    }
    return jsonResponse(toProduct(data, adminClient), 201);
  }

  if (request.method === "PUT" && productId) {
    const { product, image } = await readProductInput(request);
    const { data: existing, error: lookupError } = await adminClient
      .from("products")
      .select("id, image_path")
      .eq("id", productId)
      .maybeSingle();

    if (lookupError) {
      console.error("Unable to find product:", lookupError);
      return jsonResponse({ error: "Database request failed" }, 500);
    }
    if (!existing) {
      return jsonResponse({ message: "Product not found" }, 404);
    }

    const newImagePath = image
      ? await uploadImage(adminClient, user.id, image)
      : undefined;
    const update = newImagePath
      ? { ...product, image_path: newImagePath }
      : product;
    const { data, error } = await adminClient
      .from("products")
      .update(update)
      .eq("id", productId)
      .select("*")
      .single();

    if (error) {
      if (newImagePath) {
        await removeImage(adminClient, newImagePath);
      }
      console.error("Unable to update product:", error);
      return jsonResponse({ error: "Unable to update product" }, 400);
    }

    if (newImagePath && existing.image_path) {
      try {
        await removeImage(adminClient, existing.image_path);
      } catch (cleanupError) {
        console.error(
          "Product updated but old image cleanup failed:",
          cleanupError,
        );
      }
    }
    return jsonResponse(toProduct(data, adminClient));
  }

  if (request.method === "DELETE" && productId) {
    const { data: existing, error: lookupError } = await adminClient
      .from("products")
      .select("id, image_path")
      .eq("id", productId)
      .maybeSingle();

    if (lookupError) {
      console.error("Unable to find product:", lookupError);
      return jsonResponse({ error: "Database request failed" }, 500);
    }
    if (!existing) {
      return jsonResponse({ message: "Product not found" }, 404);
    }

    const { error } = await adminClient
      .from("products")
      .delete()
      .eq("id", productId);

    if (error) {
      console.error("Unable to delete product:", error);
      return jsonResponse({ error: "Unable to delete product" }, 500);
    }

    try {
      await removeImage(adminClient, existing.image_path);
    } catch (cleanupError) {
      console.error("Product deleted but image cleanup failed:", cleanupError);
      return jsonResponse(
        { error: "Product deleted, but its image could not be removed" },
        500,
      );
    }
    return jsonResponse({ message: "Product deleted" });
  }

  return jsonResponse({ message: "Method not allowed" }, 405);
}

Deno.serve(async (request) => {
  try {
    return await handleRequest(request);
  } catch (error) {
    if (error instanceof InputError) {
      return jsonResponse({ error: error.message }, 400);
    }

    console.error("Product function failed:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});
