import base64
import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine, func, select
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker

load_dotenv()

# SQLite is a zero-setup local fallback; use DATABASE_URL from .env for MySQL.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./civic_connect.db")
SECRET_KEY = os.getenv("SECRET_KEY", "change-this-local-development-secret")
engine_options = {"pool_pre_ping": True}
if DATABASE_URL.startswith("sqlite"):
    engine_options["connect_args"] = {"check_same_thread": False}
engine = create_engine(DATABASE_URL, **engine_options)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(180), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(24), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    problems: Mapped[list["Problem"]] = relationship(back_populates="reporter")


class Problem(Base):
    __tablename__ = "problems"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(180), index=True)
    description: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(60), index=True)
    location: Mapped[str] = mapped_column(String(180))
    image_url: Mapped[str | None] = mapped_column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="Submitted", index=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    reporter: Mapped[User] = relationship(back_populates="problems")
    interests: Mapped[list["Interest"]] = relationship(back_populates="problem", cascade="all, delete-orphan")
    solutions: Mapped[list["Solution"]] = relationship(back_populates="problem", cascade="all, delete-orphan")


class Interest(Base):
    __tablename__ = "interests"
    __table_args__ = (UniqueConstraint("problem_id", "user_id", name="unique_problem_interest"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    problem_id: Mapped[int] = mapped_column(ForeignKey("problems.id"))
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    problem: Mapped[Problem] = relationship(back_populates="interests")
    user: Mapped[User] = relationship()


class Solution(Base):
    __tablename__ = "solutions"
    id: Mapped[int] = mapped_column(primary_key=True)
    content: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(30), default="Proposed")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    problem_id: Mapped[int] = mapped_column(ForeignKey("problems.id"), index=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    problem: Mapped[Problem] = relationship(back_populates="solutions")
    author: Mapped[User] = relationship()


class RegisterInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)
    role: Literal["citizen", "university", "industry"]


class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)
    role: str | None = None


class ProblemInput(BaseModel):
    title: str = Field(min_length=4, max_length=180)
    description: str = Field(min_length=10, max_length=5000)
    category: Literal["Education", "Healthcare", "Water and Sanitation", "Agriculture", "Environment", "Infrastructure"]
    location: str = Field(min_length=2, max_length=180)
    image_url: str | None = None


class ProblemUpdate(BaseModel):
    status: Literal["Submitted", "Under Review", "In Progress", "Resolved"] | None = None
    verified: bool | None = None


class InterestInput(BaseModel):
    note: str | None = Field(default=None, max_length=1000)


class SolutionInput(BaseModel):
    content: str = Field(min_length=10, max_length=5000)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    role: str
    created_at: datetime


class ProblemOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    location: str
    image_url: str | None
    status: str
    verified: bool
    created_at: datetime
    reporter_id: int
    reporter_name: str
    interests: int


class SolutionOut(BaseModel):
    id: int
    content: str
    status: str
    created_at: datetime
    author_name: str
    author_role: str


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
    return f"pbkdf2_sha256${base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, salt_text, digest_text = stored.split("$", 2)
        salt, expected = base64.b64decode(salt_text), base64.b64decode(digest_text)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def sign_token(user: User) -> str:
    expires = int((datetime.now(timezone.utc) + timedelta(hours=12)).timestamp())
    payload = f"{user.id}:{user.role}:{expires}"
    signature = hmac.new(SECRET_KEY.encode(), payload.encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(f"{payload}:{base64.urlsafe_b64encode(signature).decode()}".encode()).decode()


def parse_token(token: str) -> tuple[int, str]:
    try:
        raw = base64.urlsafe_b64decode(token.encode()).decode()
        user_id, role, expires, signature = raw.rsplit(":", 3)
        payload = f"{user_id}:{role}:{expires}"
        expected = base64.urlsafe_b64encode(hmac.new(SECRET_KEY.encode(), payload.encode(), hashlib.sha256).digest()).decode()
        if not hmac.compare_digest(signature, expected) or int(expires) < int(datetime.now(timezone.utc).timestamp()):
            raise ValueError
        return int(user_id), role
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session.") from exc


security = HTTPBearer(auto_error=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def current_user(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(security)], db: Annotated[Session, Depends(get_db)]) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    user_id, token_role = parse_token(credentials.credentials)
    user = db.get(User, user_id)
    if not user or user.role != token_role:
        raise HTTPException(status_code=401, detail="Session is no longer valid.")
    return user


def require_roles(*allowed: str):
    def dependency(user: Annotated[User, Depends(current_user)]) -> User:
        if user.role not in allowed:
            raise HTTPException(status_code=403, detail="Your role cannot perform this action.")
        return user
    return dependency


def problem_out(problem: Problem) -> ProblemOut:
    return ProblemOut(
        id=problem.id, title=problem.title, description=problem.description, category=problem.category,
        location=problem.location, image_url=problem.image_url, status=problem.status, verified=problem.verified,
        created_at=problem.created_at, reporter_id=problem.reporter_id, reporter_name=problem.reporter.name,
        interests=len(problem.interests),
    )


def seed_database(db: Session):
    if db.scalar(select(func.count(User.id))):
        return
    accounts = [
        User(name="Civic Connect Admin", email="admin@civicconnect.org", password_hash=hash_password("Admin@123"), role="admin"),
        User(name="Priya Nair", email="citizen@demo.com", password_hash=hash_password("Demo@123"), role="citizen"),
        User(name="North Valley University", email="university@demo.com", password_hash=hash_password("Demo@123"), role="university"),
        User(name="Apex Tech Labs", email="industry@demo.com", password_hash=hash_password("Demo@123"), role="industry"),
    ]
    db.add_all(accounts)
    db.commit()


app = FastAPI(title="Civic Connect API", version="1.0.0")
origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.on_event("startup")
def startup():
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_database(db)


@app.get("/api/health")
def health():
    return {"status": "ok", "database": "mysql" if DATABASE_URL.startswith("mysql") else "sqlite-dev"}


@app.post("/api/auth/register", status_code=201)
def register(payload: RegisterInput, db: Annotated[Session, Depends(get_db)]):
    if db.scalar(select(User).where(User.email == payload.email.lower())):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    user = User(name=payload.name.strip(), email=payload.email.lower(), password_hash=hash_password(payload.password), role=payload.role)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"access_token": sign_token(user), "token_type": "bearer", "user": UserOut.model_validate(user)}


@app.post("/api/auth/login")
def login(payload: LoginInput, db: Annotated[Session, Depends(get_db)]):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password.")
    if payload.role and user.role != payload.role:
        raise HTTPException(status_code=403, detail=f"This account is registered as a {user.role}, not {payload.role}.")
    return {"access_token": sign_token(user), "token_type": "bearer", "user": UserOut.model_validate(user)}


@app.get("/api/auth/me", response_model=UserOut)
def me(user: Annotated[User, Depends(current_user)]):
    return user


@app.get("/api/problems", response_model=list[ProblemOut])
def list_problems(category: str | None = None, db: Session = Depends(get_db), _: User = Depends(current_user)):
    statement = select(Problem).order_by(Problem.created_at.desc())
    if category:
        statement = statement.where(Problem.category == category)
    return [problem_out(problem) for problem in db.scalars(statement).unique().all()]


@app.post("/api/problems", response_model=ProblemOut, status_code=201)
def create_problem(payload: ProblemInput, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(require_roles("citizen"))]):
    problem = Problem(**payload.model_dump(), reporter_id=user.id)
    db.add(problem)
    db.commit()
    db.refresh(problem)
    return problem_out(problem)


@app.patch("/api/problems/{problem_id}", response_model=ProblemOut)
def update_problem(problem_id: int, payload: ProblemUpdate, db: Annotated[Session, Depends(get_db)], _: Annotated[User, Depends(require_roles("admin"))]):
    problem = db.get(Problem, problem_id)
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found.")
    for key, value in payload.model_dump(exclude_none=True).items():
        setattr(problem, key, value)
    db.commit()
    db.refresh(problem)
    return problem_out(problem)


@app.post("/api/problems/{problem_id}/interest")
def express_interest(problem_id: int, payload: InterestInput, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(require_roles("university", "industry"))]):
    if not db.get(Problem, problem_id):
        raise HTTPException(status_code=404, detail="Problem not found.")
    existing = db.scalar(select(Interest).where(Interest.problem_id == problem_id, Interest.user_id == user.id))
    if existing:
        return {"message": "Interest already recorded.", "created": False}
    db.add(Interest(problem_id=problem_id, user_id=user.id, note=payload.note))
    db.commit()
    return {"message": "Interest recorded.", "created": True}


@app.post("/api/problems/{problem_id}/solutions", response_model=SolutionOut, status_code=201)
def add_solution(problem_id: int, payload: SolutionInput, db: Annotated[Session, Depends(get_db)], user: Annotated[User, Depends(require_roles("university"))]):
    if not db.get(Problem, problem_id):
        raise HTTPException(status_code=404, detail="Problem not found.")
    solution = Solution(problem_id=problem_id, author_id=user.id, content=payload.content)
    db.add(solution)
    db.commit()
    db.refresh(solution)
    return SolutionOut(id=solution.id, content=solution.content, status=solution.status, created_at=solution.created_at, author_name=user.name, author_role=user.role)


@app.get("/api/problems/{problem_id}/solutions", response_model=list[SolutionOut])
def list_solutions(problem_id: int, db: Annotated[Session, Depends(get_db)], _: Annotated[User, Depends(current_user)]):
    solutions = db.scalars(select(Solution).where(Solution.problem_id == problem_id).order_by(Solution.created_at.desc())).all()
    return [SolutionOut(id=s.id, content=s.content, status=s.status, created_at=s.created_at, author_name=s.author.name, author_role=s.author.role) for s in solutions]


@app.get("/api/solutions")
def all_solutions(db: Annotated[Session, Depends(get_db)], _: Annotated[User, Depends(current_user)]):
    rows = db.scalars(select(Solution).order_by(Solution.created_at.desc())).all()
    return [{"id": row.id, "problem_id": row.problem_id, "problem_title": row.problem.title, "content": row.content, "status": row.status, "created_at": row.created_at, "author_name": row.author.name, "author_role": row.author.role} for row in rows]


@app.get("/api/users", response_model=list[UserOut])
def list_users(db: Annotated[Session, Depends(get_db)], _: Annotated[User, Depends(require_roles("admin"))]):
    return db.scalars(select(User).order_by(User.created_at.desc())).all()


@app.get("/api/collaborations")
def collaborations(db: Annotated[Session, Depends(get_db)], _: Annotated[User, Depends(current_user)]):
    rows = db.scalars(select(Interest).order_by(Interest.created_at.desc())).all()
    return [{"id": row.id, "problem_id": row.problem_id, "problem_title": row.problem.title, "partner_name": row.user.name, "partner_role": row.user.role, "created_at": row.created_at} for row in rows]


@app.get("/api/dashboard")
def dashboard(db: Annotated[Session, Depends(get_db)], _: Annotated[User, Depends(current_user)]):
    return {
        "problems": db.scalar(select(func.count(Problem.id))),
        "submitted": db.scalar(select(func.count(Problem.id)).where(Problem.status == "Submitted")),
        "collaborations": db.scalar(select(func.count(Interest.id))),
        "solutions": db.scalar(select(func.count(Solution.id))),
    }
