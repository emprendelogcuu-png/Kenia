## Emprendelog (frontend + backend)

Proyecto minimalista con:

- **Frontend**: HTML/CSS/JavaScript (vanilla) en `frontend/`
- **Backend**: Node.js + Express + MongoDB (Mongoose) en `backend/`

### Requisitos

- Node.js 18+ (recomendado)
- Una URI de MongoDB (luego me pasas tu `MONGODB_URI`)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# editar .env y pegar tu MONGODB_URI
npm run dev
```

El backend corre en `http://localhost:4000`.

### Frontend

El frontend es **HTML/CSS/JS puro**, así que puedes abrirlo directamente:

```bash
cd frontend
npm run dev
```

Luego entra a `http://127.0.0.1:3000` y la app llamará a la API en `http://localhost:4000`.

Si quieres, puedes reemplazar el logo en `logo.png` por el tuyo.

