const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cloudinary = require("cloudinary").v2;

const app = express();
const PORT = process.env.PORT || 3000;

const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
    FRONTEND_ORIGIN
} = process.env;

if (
    !CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET
) {
    console.error("Faltan las credenciales de Cloudinary.");
    process.exit(1);
}

cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
});

app.use(helmet());

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || !FRONTEND_ORIGIN || origin === FRONTEND_ORIGIN) {
            return callback(null, true);
        }

        return callback(new Error("Origen no autorizado"));
    }
}));

app.use(express.json());

app.use("/api", rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false
}));

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

function decodeCursor(cursor) {
    if (!cursor) return {};

    try {
        return JSON.parse(
            Buffer.from(cursor, "base64url").toString("utf8")
        );
    } catch {
        return {};
    }
}

function encodeCursor(data) {
    return Buffer.from(JSON.stringify(data)).toString("base64url");
}

async function getResources(resourceType, cursor, limit) {
    const options = {
        resource_type: resourceType,
        type: "upload",
        max_results: limit
    };

    if (cursor) {
        options.next_cursor = cursor;
    }

    return cloudinary.api.resources(options);
}

function formatResource(resource) {
    return {
        public_id: resource.public_id,
        resource_type: resource.resource_type,
        format: resource.format,
        bytes: resource.bytes,
        created_at: resource.created_at,
        secure_url: resource.secure_url,
        width: resource.width,
        height: resource.height,
        duration: resource.duration,
        filename: resource.public_id.split("/").pop()
    };
}

app.get("/api/resources", async (req, res) => {
    try {
        const category = req.query.category || "photos";
        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 50, 1),
            100
        );

        const cursors = decodeCursor(req.query.cursor);

        let resources = [];
        let nextCursors = {};

        if (category === "photos") {
            const result = await getResources(
                "image",
                cursors.image,
                limit
            );

            resources = result.resources.filter(
                item => item.format !== "pdf"
            );

            nextCursors.image = result.next_cursor || null;
        }

        else if (category === "videos") {
            const result = await getResources(
                "video",
                cursors.video,
                limit
            );

            resources = result.resources;
            nextCursors.video = result.next_cursor || null;
        }

        else if (category === "documents") {
            const [rawResult, imageResult] = await Promise.all([
                getResources("raw", cursors.raw, limit),
                getResources("image", cursors.image, limit)
            ]);

            const rawFiles = rawResult.resources;

            const pdfFiles = imageResult.resources.filter(
                item => item.format === "pdf"
            );

            resources = [...rawFiles, ...pdfFiles];

            nextCursors.raw = rawResult.next_cursor || null;
            nextCursors.image = imageResult.next_cursor || null;
        }

        else {
            return res.status(400).json({
                error: "Categoría no válida"
            });
        }

        resources.sort((a, b) =>
            new Date(b.created_at) - new Date(a.created_at)
        );

        const hasMore = Object.values(nextCursors).some(Boolean);

        res.json({
            resources: resources.map(formatResource),
            nextCursor: hasMore ? encodeCursor(nextCursors) : null
        });

    } catch (error) {
        console.error("Error consultando Cloudinary:", error.message);

        res.status(500).json({
            error: "No se pudieron cargar los archivos de Cloudinary."
        });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor iniciado en el puerto ${PORT}`);
});
