"""
High School Management System API

A super simple FastAPI application that allows students to view and sign up
for extracurricular activities at Mergington High School.
"""

from fastapi import FastAPI, HTTPException, Depends, Cookie, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
import os
import json
import hashlib
from pathlib import Path
from typing import Optional

security = HTTPBasic()

app = FastAPI(title="Mergington High School API",
              description="API for viewing and signing up for extracurricular activities")

# Mount the static files directory
current_dir = Path(__file__).parent
app.mount("/static", StaticFiles(directory=os.path.join(Path(__file__).parent,
          "static")), name="static")

def get_teachers():
    """Load teacher credentials from JSON file"""
    teachers_file = os.path.join(current_dir, "data", "teachers.json")
    if os.path.exists(teachers_file):
        with open(teachers_file, "r") as f:
            return json.load(f)["teachers"]
    return []

def verify_teacher(credentials: HTTPBasicCredentials = Depends(security)):
    """Verify teacher credentials and return their admin status"""
    teachers = get_teachers()
    hashed_password = hashlib.sha256(credentials.password.encode()).hexdigest()
    
    for teacher in teachers:
        if (teacher["username"] == credentials.username and 
            teacher["password"] == hashed_password):
            return {"authenticated": True, "is_admin": teacher.get("is_admin", False)}
    
    raise HTTPException(
        status_code=401,
        detail="Invalid credentials",
        headers={"WWW-Authenticate": "Basic"},
    )

def get_current_teacher(auth_info: dict = Depends(verify_teacher)):
    """Get current authenticated teacher's information"""
    return auth_info

def verify_admin(auth_info: dict = Depends(get_current_teacher)):
    """Verify that the current user is an admin"""
    if not auth_info.get("is_admin", False):
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )
    return auth_info

@app.post("/teachers", dependencies=[Depends(verify_admin)])
async def add_teacher(teacher: dict):
    """Add a new teacher (admin only)"""
    if not teacher.get("username") or not teacher.get("password"):
        raise HTTPException(
            status_code=400,
            detail="Username and password are required"
        )
    
    teachers = get_teachers()
    # Check if username already exists
    if any(t["username"] == teacher["username"] for t in teachers):
        raise HTTPException(
            status_code=400,
            detail="Username already exists"
        )
    
    # Hash the password
    teacher["password"] = hashlib.sha256(teacher["password"].encode()).hexdigest()
    teacher["is_admin"] = teacher.get("is_admin", False)
    
    teachers.append(teacher)
    
    # Save to file
    teachers_file = os.path.join(current_dir, "data", "teachers.json")
    with open(teachers_file, "w") as f:
        json.dump({"teachers": teachers}, f, indent=2)
    
    return {"message": "Teacher added successfully"}

@app.delete("/teachers/{username}", dependencies=[Depends(verify_admin)])
async def remove_teacher(username: str):
    """Remove a teacher (admin only)"""
    teachers = get_teachers()
    original_count = len(teachers)
    teachers = [t for t in teachers if t["username"] != username]
    
    if len(teachers) == original_count:
        raise HTTPException(
            status_code=404,
            detail="Teacher not found"
        )
    
    # Save to file
    teachers_file = os.path.join(current_dir, "data", "teachers.json")
    with open(teachers_file, "w") as f:
        json.dump({"teachers": teachers}, f, indent=2)
    
    return {"message": "Teacher removed successfully"}

@app.get("/teachers", dependencies=[Depends(verify_admin)])
async def list_teachers():
    """List all teachers (admin only)"""
    teachers = get_teachers()
    # Remove password hashes from response
    return {"teachers": [{"username": t["username"], "is_admin": t.get("is_admin", False)} 
                        for t in teachers]}

@app.post("/activities", dependencies=[Depends(verify_admin)])
async def create_activity(activity: dict):
    """Create a new activity (admin only)"""
    if not activity.get("name") or not all(k in activity for k in ["description", "schedule", "max_participants"]):
        raise HTTPException(
            status_code=400,
            detail="Activity must include name, description, schedule, and max_participants"
        )
    
    if activity["name"] in activities:
        raise HTTPException(
            status_code=400,
            detail="Activity already exists"
        )
    
    # Initialize empty participants list
    activity_data = {
        "description": activity["description"],
        "schedule": activity["schedule"],
        "max_participants": activity["max_participants"],
        "participants": []
    }
    
    activities[activity["name"]] = activity_data
    return {"message": "Activity created successfully"}

@app.delete("/activities/{activity_name}", dependencies=[Depends(verify_admin)])
async def delete_activity(activity_name: str):
    """Delete an activity (admin only)"""
    if activity_name not in activities:
        raise HTTPException(
            status_code=404,
            detail="Activity not found"
        )
    
    del activities[activity_name]
    return {"message": "Activity deleted successfully"}

@app.put("/activities/{activity_name}", dependencies=[Depends(verify_admin)])
async def update_activity(activity_name: str, activity: dict):
    """Update an activity (admin only)"""
    if activity_name not in activities:
        raise HTTPException(
            status_code=404,
            detail="Activity not found"
        )
    
    # Update only provided fields
    current_activity = activities[activity_name]
    if "description" in activity:
        current_activity["description"] = activity["description"]
    if "schedule" in activity:
        current_activity["schedule"] = activity["schedule"]
    if "max_participants" in activity:
        current_activity["max_participants"] = activity["max_participants"]
    
    return {"message": "Activity updated successfully"}

# In-memory activity database
activities = {
    "Chess Club": {
        "description": "Learn strategies and compete in chess tournaments",
        "schedule": "Fridays, 3:30 PM - 5:00 PM",
        "max_participants": 12,
        "participants": ["michael@mergington.edu", "daniel@mergington.edu"]
    },
    "Programming Class": {
        "description": "Learn programming fundamentals and build software projects",
        "schedule": "Tuesdays and Thursdays, 3:30 PM - 4:30 PM",
        "max_participants": 20,
        "participants": ["emma@mergington.edu", "sophia@mergington.edu"]
    },
    "Gym Class": {
        "description": "Physical education and sports activities",
        "schedule": "Mondays, Wednesdays, Fridays, 2:00 PM - 3:00 PM",
        "max_participants": 30,
        "participants": ["john@mergington.edu", "olivia@mergington.edu"]
    },
    "Soccer Team": {
        "description": "Join the school soccer team and compete in matches",
        "schedule": "Tuesdays and Thursdays, 4:00 PM - 5:30 PM",
        "max_participants": 22,
        "participants": ["liam@mergington.edu", "noah@mergington.edu"]
    },
    "Basketball Team": {
        "description": "Practice and play basketball with the school team",
        "schedule": "Wednesdays and Fridays, 3:30 PM - 5:00 PM",
        "max_participants": 15,
        "participants": ["ava@mergington.edu", "mia@mergington.edu"]
    },
    "Art Club": {
        "description": "Explore your creativity through painting and drawing",
        "schedule": "Thursdays, 3:30 PM - 5:00 PM",
        "max_participants": 15,
        "participants": ["amelia@mergington.edu", "harper@mergington.edu"]
    },
    "Drama Club": {
        "description": "Act, direct, and produce plays and performances",
        "schedule": "Mondays and Wednesdays, 4:00 PM - 5:30 PM",
        "max_participants": 20,
        "participants": ["ella@mergington.edu", "scarlett@mergington.edu"]
    },
    "Math Club": {
        "description": "Solve challenging problems and participate in math competitions",
        "schedule": "Tuesdays, 3:30 PM - 4:30 PM",
        "max_participants": 10,
        "participants": ["james@mergington.edu", "benjamin@mergington.edu"]
    },
    "Debate Team": {
        "description": "Develop public speaking and argumentation skills",
        "schedule": "Fridays, 4:00 PM - 5:30 PM",
        "max_participants": 12,
        "participants": ["charlotte@mergington.edu", "henry@mergington.edu"]
    }
}


@app.get("/")
def root():
    return RedirectResponse(url="/static/index.html")


@app.get("/activities")
def get_activities():
    return activities


@app.post("/activities/{activity_name}/signup")
def signup_for_activity(
    activity_name: str, 
    email: str,
    authenticated: bool = Depends(verify_teacher)
):
    """Sign up a student for an activity. Requires teacher authentication."""
    # Validate activity exists
    if activity_name not in activities:
        raise HTTPException(status_code=404, detail="Activity not found")

    # Get the specific activity
    activity = activities[activity_name]

    # Validate student is not already signed up
    if email in activity["participants"]:
        raise HTTPException(
            status_code=400,
            detail="Student is already signed up"
        )

    # Add student
    activity["participants"].append(email)
    return {"message": f"Signed up {email} for {activity_name}"}


@app.delete("/activities/{activity_name}/unregister")
def unregister_from_activity(
    activity_name: str, 
    email: str,
    authenticated: bool = Depends(verify_teacher)
):
    """Unregister a student from an activity. Requires teacher authentication."""
    # Validate activity exists
    if activity_name not in activities:
        raise HTTPException(status_code=404, detail="Activity not found")

    # Get the specific activity
    activity = activities[activity_name]

    # Validate student is signed up
    if email not in activity["participants"]:
        raise HTTPException(
            status_code=400,
            detail="Student is not signed up for this activity"
        )

    # Remove student
    activity["participants"].remove(email)
    return {"message": f"Unregistered {email} from {activity_name}"}
