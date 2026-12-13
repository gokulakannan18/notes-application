const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authMessage = document.getElementById("authMessage");
function showToast(title, message, type = "success") {
    const toastContainer = document.getElementById("toastContainer");
    if (!toastContainer) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let icon = "✓";

    if (type === "delete") {
        icon = "🗑";
    } else if (type === "error") {
        icon = "✕";
    } else if (type === "warning") {
        icon = "!";
    } else if (type === "info") {
        icon = "i";
    }

    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-content">
            <div class="toast-title"></div>
            <div class="toast-message"></div>
        </div>
        <button class="toast-close">&times;</button>
        <div class="toast-progress"></div>
    `;

    toast.querySelector(".toast-title").textContent = title;
    toast.querySelector(".toast-message").textContent = message;

    toastContainer.appendChild(toast);

    toast.querySelector(".toast-close").addEventListener("click", () => {
        toast.classList.add("hide");
        setTimeout(() => toast.remove(), 300);
    });

    setTimeout(() => {
        toast.classList.add("hide");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value;
        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            authMessage.textContent = data.message;

          if (response.ok) {
    registerForm.reset();

    sessionStorage.setItem("registerSuccess", "true");

    window.location.href = "login.html";
} else {
    showToast("Registration Failed", data.message || "Unable to register.", "error");
}
        } catch (error) {
            authMessage.textContent = "Something went wrong. Please try again.";
            showToast("Registration Failed", "Something went wrong. Please try again.", "error");
        }
    });
}
if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            authMessage.textContent = data.message;

            if (response.ok) {
                loginForm.reset();
                sessionStorage.setItem("loginSuccess", "true");
                window.location.href = "index.html";
            } else {
                showToast("Login Failed", data.message || "Invalid credentials.", "error");
            }
        } catch (error) {
            authMessage.textContent = "Something went wrong. Please try again.";
            showToast("Login Failed", "Something went wrong. Please try again.", "error");
        }
    });
}
const forgotPasswordForm = document.getElementById("forgotPasswordForm");
if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("forgotEmail").value.trim();
        try {
            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            authMessage.textContent = data.message;

            if (response.ok) {
                forgotPasswordForm.reset();
                showToast("Reset Link Sent", data.message || "Check your inbox for the reset link.");
            } else {
                showToast("Request Failed", data.message || "Unable to send reset email.", "error");
            }
        } catch (error) {
            authMessage.textContent = "Something went wrong. Please try again.";
            showToast("Request Failed", "Something went wrong. Please try again.", "error");
        }
    });
}
const resetPasswordForm = document.getElementById("resetPasswordForm");
if (resetPasswordForm) {
    resetPasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const password = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const params = new URLSearchParams(window.location.search);
        const token = params.get("token");

        if (!token) {
            authMessage.textContent = "Reset token is missing.";
            showToast("Invalid Link", "Reset token is missing.", "error");
            return;
        }

        if (password !== confirmPassword) {
            authMessage.textContent = "Passwords do not match.";
            showToast("Password Mismatch", "Passwords do not match.", "warning");
            return;
        }

        try {
            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ token, password })
            });

            const data = await response.json();

            authMessage.textContent = data.message;

            if (response.ok) {
                resetPasswordForm.reset();
                showToast("Password Reset", "Your password has been updated. Redirecting to login...");

                setTimeout(() => {
                    window.location.href = "login.html";
                }, 2000);
            } else {
                showToast("Reset Failed", data.message || "Unable to reset password.", "error");
            }
        } catch (error) {
            authMessage.textContent = "Password reset failed. Please try again.";
            showToast("Reset Failed", "Password reset failed. Please try again.", "error");
        }
    });
}
const googleLoginBtn = document.getElementById("googleLoginBtn");

if (googleLoginBtn) {
    googleLoginBtn.addEventListener("click", () => {
        window.location.href = "/api/auth/google";
    });
}


if (sessionStorage.getItem("registerSuccess")) {
    showToast(
        "Registration Successful",
        "Your account has been created successfully. Please log in."
    );

    sessionStorage.removeItem("registerSuccess");
}

if (sessionStorage.getItem("logoutSuccess")) {
    showToast(
        "Logged Out",
        "You have been logged out successfully.",
        "info"
    );

    sessionStorage.removeItem("logoutSuccess");
}

const authPageError = new URLSearchParams(window.location.search).get("error");
if (authPageError === "disabled" && authMessage) {
    authMessage.textContent = "Your account has been deactivated by an administrator.";
    showToast("Account Suspended", "Your account has been deactivated by an administrator.", "error");
} else if (authPageError === "google" && authMessage) {
    authMessage.textContent = "Google sign-in failed. Please try again.";
    showToast("Google Sign-In Failed", "Google sign-in failed. Please try again.", "error");
}