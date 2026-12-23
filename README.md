<p align="center">
  <img src="./Frontend/public/Img.png" alt="AI Assistant" width="180" />
</p>

# AI Assistant

A full-stack AI chat application built with React, Express, MongoDB, and an
OpenAI-compatible NVIDIA inference API.

- Live demo: https://ai-assistant-nsg8.onrender.com/
- Repository: https://github.com/Harkit07/AI-Assistant

## Features

- Local signup and login with JWT authentication
- Google OAuth sign-in
- Protected user profile and chat routes
- MongoDB-backed chat threads and message history
- Searchable chat history by thread title and message content
- Conversation context for AI replies
- Streaming AI responses using Server-Sent Events (SSE)
- Markdown and syntax-highlighted responses
- English replies by default; Hindi when explicitly requested
- Responsive desktop and mobile chat interface
- Docker Compose and Kubernetes deployment support
- CI/CD workflow for Docker Hub image publishing

## Tech Stack

### Frontend

- React 19
- Vite
- Axios
- `@react-oauth/google`
- React Markdown
- Tailwind CSS
- React Toastify

### Backend

- Node.js
- Express 4
- MongoDB and Mongoose
- JWT authentication
- bcrypt password hashing
- `google-auth-library`
- `express-rate-limit`
- NVIDIA OpenAI-compatible inference API
- serverless-http for Netlify

The backend intentionally uses Express 4. For that reason,
`app.options("*", ...)` remains compatible with the current server setup.

## Repository Structure

```text
AI-Assistant/
├── .github/workflows/deploy.yml
├── Backend/
│   ├── models/
│   │   ├── Thread.js
│   │   ├── blacklistToken.js
│   │   └── user.js
│   ├── netlify/
│   │   ├── functions/server.js
│   │   └── package.json
│   ├── routes/
│   │   ├── chat.js
│   │   └── user.js
│   ├── prompts/
│   │   └── system.js
│   ├── services/
│   │   ├── user.js
│   │   └── validationResult.js
│   ├── utils/
│   │   ├── llm.js
│   │   ├── limits.js
│   │   ├── openai.js
│   │   └── openai.test.js
│   ├── middleware.js
│   ├── server.js
│   ├── Dockerfile
│   ├── netlify.toml
│   ├── .env.example
│   └── package.json
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── Login.jsx
│   │   ├── RobotLogo.jsx
│   │   ├── AuthContext.jsx
│   │   ├── ChatContext.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── k8s/
│   ├── backend-deployment.yaml
│   ├── frontend-deployment.yaml
│   ├── ingress.yaml
│   └── secrets.example.yaml
├── docker-compose.yml
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB or MongoDB Atlas
- NVIDIA-compatible OpenAI API key
- Google OAuth Web Client ID

## Environment Configuration

Never commit real API keys, database credentials, JWT secrets, or OAuth
secrets. `.env` and `k8s/secrets.yaml` are intentionally ignored by Git.

### Backend

Copy the example file:

```bash
cp Backend/.env.example Backend/.env
```

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/ai-assistant
JWT_SECRET=<long-random-secret>
OPENAI_API_KEY=<your-nvidia-api-key>
# Or use NVIDIA_API_KEY instead of OPENAI_API_KEY
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>.apps.googleusercontent.com
CLIENT_URL=http://localhost:5173
NODE_ENV=development
PORT=8080
```

- `MONGODB_URI` is passed to Mongoose.
- `JWT_SECRET` signs authentication tokens.
- `OPENAI_API_KEY` authorizes AI inference requests. The backend also accepts
  `NVIDIA_API_KEY` as an alternative when `OPENAI_API_KEY` is unset.
- `GOOGLE_CLIENT_ID` verifies Google ID tokens and access-token sessions.
- `CLIENT_URL` is a comma-separated CORS origin allowlist.
- `PORT` defaults to `8080`.

### AI inference

The backend sends chat completions to NVIDIA's OpenAI-compatible endpoint
using `nvidia/nemotron-3.5-super-vl-120b-a12b`. Requests stream responses and
use `temperature: 0.6`, `top_p: 0.7`, `max_tokens: 800`, and
`reasoning_effort: "low"`.

The backend also provides shared LLM streaming and usage-limit helpers:

- `Backend/utils/llm.js` sends streaming NVIDIA chat-completion requests and
  converts provider or stream failures into safe application errors.
- `Backend/utils/limits.js` applies a per-user chat limit of 15 requests per
  minute and a daily usage budget of 50,000 tokens.
- `Backend/prompts/system.js` defines the `v2` English-first system prompt.

### Frontend

Copy the example file:

```bash
cp Frontend/.env.example Frontend/.env
```

```env
VITE_BASE_URL=http://localhost:8080
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>.apps.googleusercontent.com
```

`VITE_BASE_URL` is used for all backend API calls.
`VITE_GOOGLE_CLIENT_ID` initializes Google Identity Services in the browser.

## Google OAuth Setup

1. Create an OAuth 2.0 Web Client in Google Cloud Console.
2. Add the local development origin:
   `http://localhost:5173`
3. Add your deployed frontend origin, for example:
   `https://your-domain.example`
4. Use the same client ID in:
   - `Backend/.env`
   - `Frontend/.env`
5. Add authorized redirect origins required by your deployment.

The frontend sends a Google access token to `POST /user/google`. The backend
verifies the token with Google, creates or links the user, and returns the
application JWT.

## Running Locally

### Start MongoDB

Use a local MongoDB instance or MongoDB Atlas.

### Start the backend

```bash
cd Backend
npm install
npm run dev
```

Backend: http://localhost:8080

### Start the frontend

```bash
cd Frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## API Routes

### Authentication (`/user`)

| Method | Route | Authentication | Description |
| --- | --- | --- | --- |
| POST | `/user/signup` | No | Register a local user |
| POST | `/user/login` | No | Log in a local user |
| POST | `/user/google` | No | Authenticate with Google |
| GET | `/user/profile` | Yes | Fetch the authenticated user |
| GET | `/user/logout` | Yes | Log out and blacklist the token |

### Threads and chat (`/api`)

| Method | Route | Authentication | Description |
| --- | --- | --- | --- |
| GET | `/api/thread` | Yes | List all user threads |
| GET | `/api/thread/:threadId` | Yes | Fetch messages in a thread |
| DELETE | `/api/thread/:threadId` | Yes | Delete a thread |
| POST | `/api/chat` | Yes | Send a message and stream the AI reply |

`POST /api/chat` returns `text/event-stream` events such as:

```text
data: {"token":"Hello"}
data: {"done":true}
```

The backend sends the most recent 10 messages as context. The AI helper also
supports provider JSON fallback responses.

## Tests

Run backend AI utility tests:

```bash
cd Backend
npm test
```

Build the frontend:

```bash
cd Frontend
npm run build
```

Lint the frontend:

```bash
cd Frontend
npm run lint
```

## Docker Compose

Start the backend, frontend, and local MongoDB:

```bash
docker-compose up --build
```

The Compose configuration reads `GOOGLE_CLIENT_ID` and `OPENAI_API_KEY` from
the shell environment. Export them before starting the stack:

```bash
export GOOGLE_CLIENT_ID=<your-google-client-id>
export OPENAI_API_KEY=<your-nvidia-api-key>
docker-compose up --build
```

## Kubernetes

The `k8s/` directory contains deployments, services, ingress rules, and a
secret template.

Create or update a real secret from the example:

```bash
cp k8s/secrets.example.yaml k8s/secrets.yaml
```

Replace placeholders in `k8s/secrets.yaml`, then apply the manifests:

```bash
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/ingress.yaml
```

Add both Kubernetes secret keys for Google OAuth:

- `google-client-id`
- `VITE_GOOGLE_CLIENT_ID`

Vite values are compiled during the frontend Docker image build. Runtime
Kubernetes environment variables cannot change an already-built Vite bundle;
pass `VITE_GOOGLE_CLIENT_ID` and `VITE_BASE_URL` as Docker build arguments in
CI.

## CI/CD

`.github/workflows/deploy.yml` builds and publishes both Docker images to Docker
Hub on pushes to `main`.

Required GitHub repository secrets:

- `DOCKER_USERNAME`
- `DOCKER_PASSWORD`
- `GOOGLE_CLIENT_ID`

The frontend workflow passes `VITE_GOOGLE_CLIENT_ID` as a Docker build argument.

## Netlify

The backend includes a Netlify serverless entry point.

Configure these Netlify environment variables:

- `MONGODB_URI`
- `JWT_SECRET`
- `OPENAI_API_KEY` or `NVIDIA_API_KEY`
- `GOOGLE_CLIENT_ID`
- `CLIENT_URL`

The frontend requires `VITE_BASE_URL` and `VITE_GOOGLE_CLIENT_ID` at build time.

## Security Notes

- Rotate credentials if they have been exposed.
- Use long, randomly generated JWT secrets.
- Keep MongoDB, OpenAI, Google, and Docker credentials out of source control.
- Restrict Google OAuth origins to known frontend domains.
- Configure production CORS origins explicitly.
- Use HTTPS and secure cookies for production deployments.
- Review `k8s/secrets.yaml` before applying it and never commit it.

## License

This project is open source and intended for learning, experimentation, and
personal use.
