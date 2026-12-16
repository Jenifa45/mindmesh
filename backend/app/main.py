
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.dependencies.auth import get_current_user

from app.routes.user import router as users_router
from app.routes.project import router as projects_router
from app.config.settings import settings
from app.dependencies.auth import get_current_user
from app.services.groq_service import generate_reply


app = FastAPI(title="MindMesh API")


origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://mindmesh-ebon.vercel.app",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(users_router)
app.include_router(projects_router)


@app.get("/")
def home():
    return {"msg": "backend start"}


@app.get("/me")
def me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user.get("email"),
    }


@app.get("/ping")
def ping():
    return {
        "status": "success",
        "message": "Hello from FastAPI!",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user.get("email"),
    }


class ChatRequest(BaseModel):
    message: str
    project_id: str
    conversation_history: list[dict[str, str]] = Field(default_factory=list)


@app.post("/chat/")
async def chat(
    request: ChatRequest,
    user: dict = Depends(get_current_user)
):
    try:
        reply = await generate_reply(
            message=request.message,
            conversation_history=request.conversation_history
        )

        return {
            "reply": reply,
            "project_id": request.project_id,
            "conversation_history": request.conversation_history,
            "user_id": user["id"]
        }

    except Exception:
        import traceback
        print("GROQ ERROR:")
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="AI response generation failed."
        )
