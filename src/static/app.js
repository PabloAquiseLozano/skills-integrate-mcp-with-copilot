document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const loginDialog = document.getElementById("login-dialog");
  const loginForm = document.getElementById("login-form");
  const loginBtn = document.getElementById("login-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const cancelLoginBtn = document.getElementById("cancel-login");

  let authCredentials = null;
  let isAdmin = false;

  // Authentication event listeners
  loginBtn.addEventListener("click", () => loginDialog.showModal());
  cancelLoginBtn.addEventListener("click", () => loginDialog.close());
  loginForm.addEventListener("submit", handleLogin);
  logoutBtn.addEventListener("click", handleLogout);

  // Admin panel elements
  const adminPanel = document.createElement("div");
  adminPanel.id = "admin-panel";
  adminPanel.className = "admin-panel hidden";
  adminPanel.innerHTML = `
    <div class="admin-section">
      <h2>Teacher Management</h2>
      <form id="add-teacher-form">
        <input type="text" id="new-teacher-username" placeholder="Username" required>
        <input type="password" id="new-teacher-password" placeholder="Password" required>
        <label>
          <input type="checkbox" id="new-teacher-is-admin">
          Is Admin
        </label>
        <button type="submit">Add Teacher</button>
      </form>
      <div id="teachers-list"></div>
    </div>
    <div class="admin-section">
      <h2>Activity Management</h2>
      <form id="add-activity-form">
        <input type="text" id="new-activity-name" placeholder="Activity Name" required>
        <input type="text" id="new-activity-description" placeholder="Description" required>
        <input type="text" id="new-activity-schedule" placeholder="Schedule" required>
        <input type="number" id="new-activity-max-participants" placeholder="Max Participants" required>
        <button type="submit">Add Activity</button>
      </form>
      <div id="admin-activities-list"></div>
    </div>
  `;
  document.body.appendChild(adminPanel);

  // Setup admin panel functionality
  const addTeacherForm = document.getElementById("add-teacher-form");
  const addActivityForm = document.getElementById("add-activity-form");
  const teachersList = document.getElementById("teachers-list");
  const adminActivitiesList = document.getElementById("admin-activities-list");

  function setupAdminPanel(teachers) {
    // Render teachers list
    teachersList.innerHTML = `
      <h3>Current Teachers</h3>
      <ul>
        ${teachers
          .map(
            (teacher) => `
          <li>
            ${teacher.username} ${teacher.is_admin ? "(Admin)" : ""}
            <button class="delete-teacher" data-username="${
              teacher.username
            }">Remove</button>
          </li>
        `
          )
          .join("")}
      </ul>
    `;

    // Add event listeners for teacher management
    addTeacherForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = document.getElementById("new-teacher-username").value;
      const password = document.getElementById("new-teacher-password").value;
      const isAdmin = document.getElementById("new-teacher-is-admin").checked;

      try {
        const response = await fetch("/teachers", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${authCredentials}`,
          },
          body: JSON.stringify({ username, password, is_admin: isAdmin }),
        });

        if (response.ok) {
          messageDiv.textContent = "Teacher added successfully";
          messageDiv.className = "success";
          messageDiv.classList.remove("hidden");
          // Refresh teachers list
          const teachersResponse = await fetch("/teachers", {
            headers: { Authorization: `Basic ${authCredentials}` },
          });
          const data = await teachersResponse.json();
          setupAdminPanel(data.teachers);
          addTeacherForm.reset();
        } else {
          messageDiv.textContent = "Failed to add teacher";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
        }
      } catch (error) {
        console.error("Error adding teacher:", error);
        messageDiv.textContent = "Error adding teacher";
        messageDiv.className = "error";
        messageDiv.classList.remove("hidden");
      }
    });

    // Add event listeners for removing teachers
    teachersList.addEventListener("click", async (e) => {
      if (e.target.classList.contains("delete-teacher")) {
        const username = e.target.dataset.username;
        try {
          const response = await fetch(`/teachers/${username}`, {
            method: "DELETE",
            headers: { Authorization: `Basic ${authCredentials}` },
          });

          if (response.ok) {
            messageDiv.textContent = "Teacher removed successfully";
            messageDiv.className = "success";
            messageDiv.classList.remove("hidden");
            // Refresh teachers list
            const teachersResponse = await fetch("/teachers", {
              headers: { Authorization: `Basic ${authCredentials}` },
            });
            const data = await teachersResponse.json();
            setupAdminPanel(data.teachers);
          } else {
            messageDiv.textContent = "Failed to remove teacher";
            messageDiv.className = "error";
            messageDiv.classList.remove("hidden");
          }
        } catch (error) {
          console.error("Error removing teacher:", error);
          messageDiv.textContent = "Error removing teacher";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
        }
      }
    });

    // Add event listener for activity management
    addActivityForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const activity = {
        name: document.getElementById("new-activity-name").value,
        description: document.getElementById("new-activity-description").value,
        schedule: document.getElementById("new-activity-schedule").value,
        max_participants: parseInt(
          document.getElementById("new-activity-max-participants").value
        ),
      };

      try {
        const response = await fetch("/activities", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${authCredentials}`,
          },
          body: JSON.stringify(activity),
        });

        if (response.ok) {
          messageDiv.textContent = "Activity added successfully";
          messageDiv.className = "success";
          messageDiv.classList.remove("hidden");
          // Refresh activities
          fetchActivities();
          addActivityForm.reset();
        } else {
          messageDiv.textContent = "Failed to add activity";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
        }
      } catch (error) {
        console.error("Error adding activity:", error);
        messageDiv.textContent = "Error adding activity";
        messageDiv.className = "error";
        messageDiv.classList.remove("hidden");
      }
    });
  }

  function handleLogout() {
    authCredentials = null;
    isAdmin = false;
    loginBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
    signupForm.classList.add("hidden"); // Hide signup form for non-teachers
    adminPanel.classList.add("hidden"); // Hide admin panel
    document
      .querySelectorAll(".activity-controls")
      .forEach((el) => el.classList.add("hidden")); // Hide activity controls
    messageDiv.textContent = "Logged out successfully";
    messageDiv.className = "success";
    messageDiv.classList.remove("hidden");
  }

  async function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const credentials = btoa(`${username}:${password}`);

    try {
      // Try to make an authenticated request to test credentials
      const response = await fetch("/teachers", {
        headers: {
          Authorization: `Basic ${credentials}`,
        },
      });

      if (response.ok) {
        // We can access /teachers endpoint, which means we're an admin
        const data = await response.json();
        authCredentials = credentials;
        isAdmin = true;
        loginBtn.classList.add("hidden");
        logoutBtn.classList.remove("hidden");
        signupForm.classList.remove("hidden"); // Show signup form for teachers
        document
          .querySelectorAll(".activity-controls")
          .forEach((el) => el.classList.remove("hidden")); // Show activity controls
        adminPanel.classList.remove("hidden"); // Show admin panel
        setupAdminPanel(data.teachers); // Initialize admin panel with teacher data
        loginDialog.close();
        messageDiv.textContent = "Logged in successfully as admin";
        messageDiv.className = "success";
        messageDiv.classList.remove("hidden");
        loginForm.reset();
      } else if (response.status === 403) {
        // Not an admin, try regular teacher login
        const activitiesResponse = await fetch("/activities", {
          headers: {
            Authorization: `Basic ${credentials}`,
          },
        });

        if (activitiesResponse.ok) {
          authCredentials = credentials;
          isAdmin = false;
          loginBtn.classList.add("hidden");
          logoutBtn.classList.remove("hidden");
          signupForm.classList.remove("hidden"); // Show signup form for teachers
          document
            .querySelectorAll(".activity-controls")
            .forEach((el) => el.classList.remove("hidden")); // Show activity controls
          loginDialog.close();
          messageDiv.textContent = "Logged in successfully as teacher";
          messageDiv.className = "success";
          messageDiv.classList.remove("hidden");
          loginForm.reset();
        } else {
          messageDiv.textContent = "Invalid credentials";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
        }
      } else {
        messageDiv.textContent = "Invalid credentials";
        messageDiv.className = "error";
        messageDiv.classList.remove("hidden");
      }
    } catch (error) {
      console.error("Login error:", error);
      messageDiv.textContent = "Login failed. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
    }
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft =
          details.max_participants - details.participants.length;

        // Create participants HTML with delete icons instead of bullet points
        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${details.participants
                  .map(
                    (email) =>
                      `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${name}" data-email="${email}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
            : `<p><em>No participants yet</em></p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });

      // Add event listeners to delete buttons
      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      if (!authCredentials) {
        throw new Error("Authentication required");
      }

      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Basic ${authCredentials}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      if (error.message === "Authentication required") {
        messageDiv.textContent =
          "Please login as a teacher to unregister students";
        loginDialog.showModal();
      } else {
        messageDiv.textContent = "Failed to unregister. Please try again.";
      }
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      if (!authCredentials) {
        throw new Error("Authentication required");
      }

      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${authCredentials}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      if (error.message === "Authentication required") {
        messageDiv.textContent =
          "Please login as a teacher to register students";
        loginDialog.showModal();
      } else {
        messageDiv.textContent = "Failed to sign up. Please try again.";
      }
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
