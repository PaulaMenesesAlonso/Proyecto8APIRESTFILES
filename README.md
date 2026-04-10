# API REST Files – Movies & Reviews

API REST desarrollada con **Node.js**, **Express** y **MongoDB Atlas** que permite gestionar películas y reseñas con subida de archivos a **Cloudinary**.
Cada modelo tiene asociado un archivo en la nube (**póster** de película y **adjunto** en la review) y se garantiza que los archivos se eliminan de Cloudinary cuando dejan de usarse en la base de datos.

---

> **Contenido**
>
> 1. Tecnologías utilizadas
> 2. Estructura del proyecto
> 3. Puesta en marcha
> 4. Modelos de datos
> 5. Gestión de archivos con Cloudinary
> 6. Reutilización del storage
> 7. Endpoints
> 8. Seed
> 9. Notas finales
> 10. Requisitos del proyecto
> 11. Autora

---

## 1. Tecnologías utilizadas

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- Cloudinary
- Multer + multer-storage-cloudinary
- dotenv
- cors
- nodemon

---

## 2. Estructura del proyecto

```text
Proyecto8APIRESTFILES/
├── seed/
│   ├── seedMovies.js
│   └── movies.data.js
├── src/
│   ├── config/
│   │   ├── cloudinary.js
│   │   ├── cloudinaryStorage.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── movies.controller.js
│   │   └── reviews.controller.js
│   ├── middlewares/
│   │   └── upload.js
│   ├── models/
│   │   ├── Movie.js
│   │   └── Review.js
│   ├── routes/
│   │   ├── movies.routes.js
│   │   └── reviews.routes.js
│   └── app.js
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

**Nota sobre la estructura**

La estructura actual separa controllers, models, routes y middlewares en carpetas independientes dentro de `src/`.

Como mejora opcional, se podría agrupar todo dentro de una carpeta `api/` para seguir una arquitectura más modular y escalable.

No se ha aplicado este cambio en esta fase para evitar introducir errores en rutas ya funcionales y priorizar la estabilidad del proyecto.

---

## 3. Puesta en marcha del proyecto

### 3.1. Clonar e instalar dependencias

```bash
npm install
```

### 3.2. Variables de entorno

Crear un archivo .env en la raíz del proyecto siguiendo el modelo de .env.example:

```env
PORT=3000

MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority

CLOUDINARY_CLOUD_NAME=<cloud_name>
CLOUDINARY_API_KEY=<api_key>
CLOUDINARY_API_SECRET=<api_secret>
```

_El archivo .env no se sube al repositorio.
Para la corrección, se entrega el .env real en un documento aparte._

### 3.3. Arrancar el servidor en desarrollo

```bash
npm run dev
```

El **servidor** se levanta por defecto en:
http://localhost:3000

### 3.4. Endpoint de healthcheck

GET `/health`

- **Respuesta de ejemplo:**

```js
{
  "ok": true,
  "message": "API is running"
}
```

---

## 4. Modelos de datos

### 4.1. Movie

```js
const mongoose = require('mongoose')

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    genre: { type: String, trim: true },
    year: { type: Number, min: 1888 },
    posterUrl: { type: String, default: '' },
    posterPublicId: { type: String, default: '' },
    reviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Review'
      }
    ]
  },
  { timestamps: true }
)

module.exports = mongoose.model('Movie', movieSchema)
```

### 4.2. Review

```js
const mongoose = require('mongoose')

const reviewSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      trim: true
    },
    attachmentUrl: {
      type: String,
      default: ''
    },
    attachmentPublicId: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
)

module.exports = mongoose.model('Review', reviewSchema)
```

### 4.3. Relación entre colecciones

- Una **Movie** puede tener **múltiples Reviews**.
- El campo `Review.movie` es un `ObjectId` con `ref: 'Movie'`.
- El modelo `Movie` mantiene un array `reviews` con referencias a las reviews asociadas.

### Gestión de la relación y persistencia de datos

Se ha implementado una gestión controlada de la relación entre colecciones para garantizar la consistencia de los datos:

- Al crear una review, su `_id` se añade al array `reviews` de la película mediante `$addToSet`, evitando duplicados.
- Al eliminar una review, su referencia se elimina del array de la película mediante `$pull`.
- Al actualizar una review y cambiar su película asociada:
  - Se elimina la referencia en la película anterior.
  - Se añade a la nueva película.

De esta forma se asegura que:

- No se generan duplicados en las relaciones.
- No quedan referencias inválidas.
- No se sobrescriben datos existentes de forma incorrecta.

---

## 5. Gestión de archivos con Cloudinary

La API realiza:

1. Subida de archivos mediante Cloudinary en ambas colecciones:

- `Movie` → campo de archivo: `poster`
- `Review` → campo de archivo: `attachment`

2. Eliminación de archivos en Cloudinary cuando se borra el dato en la BBDD:

- Al hacer `DELETE` de una Movie o Review:
  - Se llama a `cloudinary.uploader.destroy(publicId)`

  - Se elimina el documento en MongoDB

- Al hacer `PUT` con un nuevo archivo:
  - Se borra primero el archivo antiguo en Cloudinary

  - Se guarda el nuevo archivo (url + public_id) en la BBDD

3. Limpieza en caso de error / validación:

- Si se sube un archivo pero falla la validación (por ejemplo, `movie` no existe o falta algún campo obligatorio), el archivo recién subido se elimina de Cloudinary antes de devolver el error.

---

## 6. Reutilización del storage de Cloudinary

Para evitar duplicar configuración, se ha creado una función reutilizable de storage:

```js
const { CloudinaryStorage } = require('multer-storage-cloudinary')
const { cloudinary } = require('./cloudinary')

const buildStorage = (folderName) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder: folderName,
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }
  })

module.exports = { buildStorage }
```

Esta función se reutiliza en el middleware de subida:

```js
const multer = require('multer')
const { buildStorage } = require('../config/cloudinaryStorage')

const moviesStorage = buildStorage('movies')
const reviewsStorage = buildStorage('reviews')

const uploadMoviePoster = multer({ storage: moviesStorage }).single('poster')
const uploadReviewAttachment = multer({ storage: reviewsStorage }).single(
  'attachment'
)

module.exports = { uploadMoviePoster, uploadReviewAttachment }
```

- Los `pósters` de películas se guardan en la carpeta `movies`.

- Los `adjuntos` de reviews se guardan en la carpeta `reviews`.

---

## 7. Endpoints

### 7.1. Movies

**Base path:** `/movies`

| Método | Endpoint      | Descripción                                                                         | Body                  | Notas                                                                                                                                                                              |
| ------ | ------------- | ----------------------------------------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/movies`     | Lista todas las películas                                                           | –                     | Devuelve un array de Movies.                                                                                                                                                       |
| GET    | `/movies/:id` | Obtiene una película por su ID                                                      | –                     | `404` si la película no existe.                                                                                                                                                    |
| POST   | `/movies`     | Crea una nueva película                                                             | `multipart/form-data` | Campos: `title`, `genre`, `year`, archivo `poster` (opcional).                                                                                                                     |
| PUT    | `/movies/:id` | Actualiza una película existente                                                    | `multipart/form-data` | Campos opcionales: `title`, `genre`, `year`, `poster`.                                                                                                                             |
| DELETE | `/movies/:id` | Elimina una película y su póster en Cloudinary (si hay), las reviews y los adjuntos | –                     | Borra también el archivo usando `posterPublicId` en Cloudinary, las reviews asociadas a esa película y si tienen `attachmentPublicId`, elimina también sus adjuntos en Cloudinary. |

**Campos esperados en `POST /movies` (form-data):**

- `title` → **obligatorio** (Text)
- `genre` → opcional (Text)
- `year` → opcional (Text/Number)
- `poster` → opcional (File) → se sube a Cloudinary

Respuesta 200/201 → Movie creada, incluyendo `posterUrl` y `posterPublicId` si se ha subido imagen.

**Comportamiento en `PUT /movies/:id`:**

- Si se envía un nuevo `poster`, se:
  - elimina el póster anterior en Cloudinary (`posterPublicId`),
  - se guarda el nuevo archivo y se actualiza la Movie.

**Respuestas típicas:**

- `200 OK` → Movie encontrada / actualizada.
- `201 Created` → Movie creada.
- `404 Not Found` → `{ "message": "Movie not found" }`.

### 7.2. Reviews

**Base path:** `/reviews`

| Método | Endpoint       | Descripción                                               | Body                  | Notas                                                                  |
| ------ | -------------- | --------------------------------------------------------- | --------------------- | ---------------------------------------------------------------------- |
| GET    | `/reviews`     | Lista todas las reviews                                   | –                     | Soporta filtro `?movieId=<id_de_movie>`. Devuelve `movie` populado.    |
| GET    | `/reviews/:id` | Obtiene una review por ID                                 | –                     | Devuelve review con `movie` populado. `404` si no existe.              |
| POST   | `/reviews`     | Crea una nueva review                                     | `multipart/form-data` | Campos: `movie`, `rating`, `comment`, archivo `attachment` (opcional). |
| PUT    | `/reviews/:id` | Actualiza una review existente                            | `multipart/form-data` | Puede cambiar `movie`, `rating`, `comment` y/o `attachment`.           |
| DELETE | `/reviews/:id` | Elimina una review y su adjunto en Cloudinary (si existe) | –                     | Borra también el archivo usando `attachmentPublicId` en Cloudinary.    |

**Detalles de `GET /reviews`:**

- `GET /reviews` → devuelve todas las reviews.
- `GET /reviews?movieId=<id_de_movie>` → filtra por película.
- En ambos casos, el campo `movie` viene **populado** con datos básicos de la Movie.

**Campos esperados en `POST /reviews` (form-data):**

- `movie` → **obligatorio** (Text, ID de Movie existente)
- `rating` → **obligatorio** (Text/Number, 1–5)
- `comment` → opcional (Text)
- `attachment` → opcional (File) → se sube a Cloudinary

Si el `movie` no existe o faltan campos obligatorios:

- Se devuelve error (`400` o `404`),
- Si se subió `attachment`, se elimina de Cloudinary para no dejar archivos huérfanos.

**Comportamiento en `PUT /reviews/:id`:**

- Permite actualizar:
  - `movie` (si cambia, se valida que la nueva Movie exista),
  - `rating`,
  - `comment`,
  - `attachment` (si llega uno nuevo, se borra el antiguo en Cloudinary y se guarda el nuevo).
- Si la review no existe → `404 { "message": "Review not found" }`.
- Si se intenta cambiar `movie` a un ID inexistente → `404 { "message": "Movie not found" }`.

**Comportamiento en `DELETE /reviews/:id`:**

- Elimina la review en Mongo.
- Si existe `attachmentPublicId`, también se elimina el archivo en Cloudinary.
- Respuestas:
  - `200 OK` → `{ "message": "Review deleted" }`
  - `404 Not Found` → `{ "message": "Review not found" }`

---

## 8. Seed

El proyecto incluye una seed para la colección `movies`.

Archivo de seed:

```js
- /seed/movies.data.js → datos de ejemplo para la colección movies
- /seed/seedMovies.js → script que ejecuta la seed
```

La seed:

- Conecta a la base de datos.

- Elimina el contenido de la colección movies.

- Inserta un conjunto de películas de ejemplo.

- Cierra la conexión.

**Ejecución de la seed**

En `package.json` se incluye el script:

```js
"scripts": {
  "seed": "node seed/seedMovies.js"
}
```

Para ejecutar la seed:

```bash
npm run seed
```

Después de ejecutar la seed, se puede comprobar el resultado con:

GET `/movies`

---

## 9. Notas finales

- El repositorio está preparado para trabajar con `.env.example` como referencia de configuración.

- La API está diseñada para no dejar archivos huérfanos en Cloudinary:
  - Borrado al eliminar recursos.
  - Reemplazo controlado en los `PUT`.
  - Limpieza en caso de errores de validación.

- Se ha intentado reutilizar al máximo la configuración de Cloudinary a través de la función `buildStorage(folderName)` para gestionar distintas carpetas (`movies`, `reviews`) con la misma lógica.

- Se han implementado validaciones adicionales para mejorar la robustez de la API:
  - Validación de `ObjectId` en rutas para evitar errores de Mongoose.
  - Validación del campo `rating` para asegurar que sea un valor numérico válido.

- Se ha añadido control de subida de archivos mediante Multer:
  - Restricción de tipos de archivo permitidos (JPG, JPEG, PNG, WEBP).
  - Límite de tamaño de archivo para evitar cargas excesivas.

- Se ha implementado un middleware de manejo de errores global:
  - Control de errores de Multer (tipo de archivo y tamaño).
  - Manejo de errores de validación y formato de ID.
  - Respuestas consistentes en caso de error.

---

## 10. Requisitos del proyecto

- [x] Servidor con **Express**
- [x] Conexión a **Mongo Atlas** mediante **Mongoose**
- [x] Creación de **dos modelos**, ambos con un campo para almacenar un archivo
- [x] Una **semilla** que sube datos a una de las colecciones
- [x] Una **relación** entre colecciones
- [x] **CRUD completo** de todas las colecciones
- [x] `README.md` con la documentación del proyecto y los endpoints
- [x] **Subida de archivos** mediante Cloudinary en ambas colecciones
- [x] **Eliminación de archivos** en Cloudinary cuando se borra el dato en la BBDD
- [x] Intento de **reutilización del storage** de Cloudinary cambiando la carpeta

---

## 11. Autora

Paula Meneses Alonso
Proyecto desarrollado para el módulo de Backend.
