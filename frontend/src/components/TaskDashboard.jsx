import React, { useEffect, useState } from "react";
import api from "../api";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";

function TaskDashboard() {
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState({ title: "", description: "", deadline: "" });
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  // Apply theme on load
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Redirect if token missing
  useEffect(() => {
    if (!token) navigate("/");
  }, [token, navigate]);

  // Fetch tasks
  const fetchTasks = async () => {
    try {
      const res = await api.get("/tasks", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(res.data);
    } catch (err) {
      console.error("Error fetching tasks:", err.response?.data || err);
      Swal.fire("Error", "Unable to load tasks.", "error");
    }
  };

  // Add task
  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    try {
      const res = await api.post("/tasks", newTask, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks([...tasks, res.data]);
      setNewTask({ title: "", description: "", deadline: "" });
      Swal.fire("Added!", "Task created successfully.", "success");
    } catch (err) {
      Swal.fire("Error", "Failed to add task.", "error");
    }
  };

  // Toggle completion
  const toggleTask = async (id) => {
    try {
      const res = await api.patch(`/tasks/toggle/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(tasks.map((t) => (t.id === id ? res.data : t)));
    } catch {
      Swal.fire("Error", "Failed to toggle task.", "error");
    }
  };

  // Edit task
  const editTask = async (task) => {
    const { value: formValues } = await Swal.fire({
      title: "Edit Task",
      html: `
        <input id="swal-title" class="swal2-input" placeholder="Title" value="${task.title}" />
        <textarea id="swal-desc" class="swal2-textarea" placeholder="Description">${task.description || ""}</textarea>
        <input id="swal-deadline" type="datetime-local" class="swal2-input" value="${
          task.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : ""
        }" />
      `,
      preConfirm: () => ({
        title: document.getElementById("swal-title").value,
        description: document.getElementById("swal-desc").value,
        deadline: document.getElementById("swal-deadline").value,
      }),
    });

    if (formValues) {
      try {
        const res = await api.put(`/tasks/${task.id}`, formValues, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTasks(tasks.map((t) => (t.id === task.id ? res.data.task : t)));
        Swal.fire("Updated!", "Task updated successfully.", "success");
      } catch {
        Swal.fire("Error", "Failed to update task.", "error");
      }
    }
  };

  // Delete task
  const deleteTask = async (id) => {
    const confirm = await Swal.fire({
      title: "Delete Task?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
    });

    if (confirm.isConfirmed) {
      try {
        await api.delete(`/tasks/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTasks(tasks.filter((t) => t.id !== id));
        Swal.fire("Deleted!", "Task removed successfully.", "success");
      } catch {
        Swal.fire("Error", "Failed to delete task.", "error");
      }
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return (
    <div className="dashboard">
      {/* 🌙 Theme Toggle Button */}
      <button
        className="theme-toggle"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      >
        {theme === "light" ? "🌙 Dark Mode" : "🌞 Light Mode"}
      </button>

      <h2>My Tasks</h2>

      {/* Add Task Form */}
      <form onSubmit={addTask} className="task-form">
        <input
          type="text"
          placeholder="Task title"
          value={newTask.title}
          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
          required
        />
        <textarea
          placeholder="Description (optional)"
          value={newTask.description}
          onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
        />
        <input
          type="datetime-local"
          value={newTask.deadline}
          onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
        />
        <button type="submit">Add Task</button>
      </form>

      {/* Task List */}
      <ul className="task-list">
        {tasks.map((t) => (
          <li key={t.id} className={`task-item ${t.completed ? "done" : ""}`}>
            <div className="task-info">
              <h3>{t.title}</h3>
              {t.description && <p>{t.description}</p>}
              {t.deadline && (
                <p className="deadline">🕒 Deadline: {new Date(t.deadline).toLocaleString()}</p>
              )}
            </div>
            <div className="task-actions">
              <button onClick={() => toggleTask(t.id)}>
                {t.completed ? "Undo" : "Done"}
              </button>
              <button onClick={() => editTask(t)}>Edit</button>
              <button onClick={() => deleteTask(t.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>

      {/* Logout */}
      <button
        className="logout"
        onClick={() => {
          localStorage.removeItem("token");
          navigate("/");
        }}
      >
        Logout
      </button>
    </div>
  );
}

export default TaskDashboard;
