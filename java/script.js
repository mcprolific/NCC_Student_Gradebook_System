

document.addEventListener("DOMContentLoaded", () => {
    // This is my data, saved to local storage
    if (!localStorage.getItem("edugradeData")) {
        let sampleData = {
            courses: [
                { id: 1, courseName: "Mathematics", teacher: "Mr. Smith", credits: 3 },
                { id: 2, courseName: "English", teacher: "Mrs. Brown", credits: 3 },
                { id: 3, courseName: "Science", teacher: "Dr. Lee", credits: 4 },
                { id: 4, courseName: "History", teacher: "Ms. Davis", credits: 3 },
                { id: 5, courseName: "Physical Education", teacher: "Coach Williams", credits: 2 }
            ],
            students: [
                { id: 1, name: "Alice Johnson", email: "alice@example.com", password: "student123", enrolledCourses: [1, 2, 3] },
                { id: 2, name: "Brian Okafor", email: "brian@example.com", password: "student123", enrolledCourses: [1, 2, 3] },
                { id: 3, name: "Chinwe Adeyemi", email: "chinwe@example.com", password: "student123", enrolledCourses: [1, 2, 3, 4] },
                { id: 4, name: "David Okonkwo", email: "david@example.com", password: "student123", enrolledCourses: [1, 2, 3] },
                { id: 5, name: "Esther Nwankwo", email: "esther@example.com", password: "student123", enrolledCourses: [1, 2, 3, 5] }
            ],
            grades: [
                { studentId: 1, courseId: 1, grade: 85 },
                { studentId: 1, courseId: 2, grade: 92 },
                { studentId: 1, courseId: 3, grade: 78 },
                { studentId: 2, courseId: 1, grade: 74 },
                { studentId: 2, courseId: 2, grade: 88 },
                { studentId: 2, courseId: 3, grade: 90 },
                { studentId: 3, courseId: 1, grade: 95 },
                { studentId: 3, courseId: 2, grade: 87 },
                { studentId: 3, courseId: 3, grade: 91 },
                { studentId: 3, courseId: 4, grade: 89 },
                { studentId: 4, courseId: 1, grade: 68 },
                { studentId: 4, courseId: 2, grade: 75 },
                { studentId: 4, courseId: 3, grade: 82 },
                { studentId: 5, courseId: 1, grade: 91 },
                { studentId: 5, courseId: 2, grade: 89 },
                { studentId: 5, courseId: 3, grade: 94 },
                { studentId: 5, courseId: 5, grade: 88 }
            ],
            admins: [
                { username: "admin", password: "admin123", name: "Admin User", email: "admin@edugrade.com" }
            ]
        };
        localStorage.setItem("edugradeData", JSON.stringify(sampleData));
    }

    let data = JSON.parse(localStorage.getItem("edugradeData"));

    // for responsive 
    let hamburger = document.getElementById("hamburger");
    let navMenu = document.querySelector("nav ul");

    hamburger?.addEventListener("click", () => {
        navMenu.classList.toggle("active");
    });






    // Modal Login
    let loginBtn = document.getElementById("loginBtn");
    let modal = document.getElementById("loginModal");
    let closeModal = document.getElementById("closeModal");

    loginBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        modal.style.display = "flex";
    })

    closeModal?.addEventListener("click", () => {
        modal.style.display = "none";
        loginForm.reset();
        document.getElementById("error").innerHTML = "";
    });

    window.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
        }
    });



    // Login Form
    let loginForm = document.getElementById("loginForm");

    loginForm?.addEventListener("submit", function (e) {
        e.preventDefault();

        let email = document.getElementById("email").value.trim();
        let password = document.getElementById("password").value.trim();
        let role = document.getElementById("role").value;
        let errorMsg = document.getElementById("error");

        if (!email || !password) {
            errorMsg.innerHTML = "All fields are required!";
            return;
        }

        if (role === "teacher") {
            let teacher = data.admins.find(
                (t) => (t.username === email || t.email === email) && t.password === password
            );

            if (teacher) {
                errorMsg.innerHTML = `Welcome ${teacher.name}! Redirecting to Teacher Dashboard.`;

                localStorage.setItem("loggedTeacher", JSON.stringify(teacher));
                window.location.href = "teacher-dashboard.html";

            } else {
                errorMsg.innerHTML = "Invalid teacher credentials!";
            }
        } else if (role === "student") {
            let student = data.students.find(
                (s) => s.email === email && s.password === password
            );
            if (student) {
                errorMsg.innerHTML = `Welcome ${student.name}! Redirecting to Student Dashboard.`;

                localStorage.setItem("loggedStudent", JSON.stringify(student));
                window.location.href = "student-dashboard.html";
            } else {
                errorMsg.innerHTML = "Invalid student credentials!";
            }
        }
    });

});


