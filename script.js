function login(e) {
    e.preventDefault();
    window.location.href = "dashboard.html";
}

// 🌙 Theme toggle
function toggleTheme() {
    document.body.classList.toggle("dark");
}

// 🔔 Toast notification
function showToast(message, isError = false) {
    const toast = document.getElementById("toast");

    toast.innerText = message;
    toast.style.display = "block";

    if (isError) {
        toast.classList.add("error");
    } else {
        toast.classList.remove("error");
    }

    setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
}
