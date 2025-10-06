
document.addEventListener("DOMContentLoaded", () =>{

  // get logged Teacher and data
  const loggedTeacher = JSON.parse(localStorage.getItem("loggedTeacher") || "null");
  // const edugradeData = JSON.parse(localStorage.getItem("edugradeData") || "null");

  // redirect to index if not logged
  if (!loggedTeacher) {
    alert("You must log in first!");
    // document.getElementById("error1").innerHTML = "You must log in first!"
    window.location.href = "index.html";
    return;
  }


  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menu-toggle");
  const menuLinks = Array.from(document.querySelectorAll(".sidebar nav ul li a"));
  const contentArea = document.getElementById("contentArea");
  const logoutBtn = document.getElementById("logout");

  // Sidebar toggle
  if (menuToggle) {
    menuToggle.addEventListener("click", () => sidebar.classList.toggle("active"));
  }

  // load/save helpers (support edugradeData object or separate keys)
  function loadAllData() {
    const raw = localStorage.getItem("edugradeData");
    if (raw) {
      try {
        const obj = JSON.parse(raw);
        return {
          students: Array.isArray(obj.students) ? obj.students.slice() : [],
          courses: Array.isArray(obj.courses) ? obj.courses.slice() : [],
          grades: Array.isArray(obj.grades) ? obj.grades.slice() : [],
          admins: Array.isArray(obj.admins) ? obj.admins.slice() : []
        };
      } catch (e) {
        console.warn("Could not parse edugradeData:", e);
      }
    }
    return {
      students: JSON.parse(localStorage.getItem("students") || "[]"),
      courses: JSON.parse(localStorage.getItem("courses") || "[]"),
      grades: JSON.parse(localStorage.getItem("grades") || "[]"),
      admins: JSON.parse(localStorage.getItem("admins") || "[]")
    };
  }

  function saveAllData({ students, courses, grades }) {
    if (localStorage.getItem("edugradeData")) {
      try {
        const obj = JSON.parse(localStorage.getItem("edugradeData"));
        obj.students = students;
        obj.courses = courses;
        obj.grades = grades;
        localStorage.setItem("edugradeData", JSON.stringify(obj));
        return;
      } catch (e) { /* fallback */ }
    }
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("courses", JSON.stringify(courses));
    localStorage.setItem("grades", JSON.stringify(grades));
  }

  // normalize course objects to {id, courseName, code?, credits?}
  function normalizeCourses(rawCourses) {
    // map legacy fields
    const mapped = rawCourses.map((c, i) => {
      // if it already uses courseName or id, keep fields
      const id = c.id ?? c.courseId ?? c.courseID ?? (i + 1);
      const courseName = c.courseName ?? c.name ?? c.title ?? "";
      const code = c.code ?? c.courseCode ?? c.course_code ?? "";
      const credits = c.credits ?? c.unit ?? c.units ?? c.courseUnit ?? null;
      return { id: Number(id), courseName, code, credits };
    });
    // ensure unique ids
    const maxId = mapped.reduce((m, x) => Math.max(m, Number(x.id || 0)), 0);
    mapped.forEach((m, i) => { if (!m.id) m.id = i + 1; });
    // keep order
    return mapped;
  }

  // normalize students to have id, name, email, enrolledCourses[]
  function normalizeStudents(rawStudents) {
    return rawStudents.map((s, i) => {
      const id = s.id ?? s.studentId ?? (i + 1);
      const name = s.name ?? s.fullName ?? s.studentName ?? "";
      const email = s.email ?? s.emailAddress ?? "";
      const enrolledCourses = s.enrolledCourses ?? s.courses ?? [];
      return { id: Number(id), name, email, enrolledCourses };
    });
  }

  // normalize grades to unified object forms where possible
  function normalizeGrades(rawGrades, students, courses) {
    return rawGrades.map(g => {
      // If already normalized (studentId & courseId)
      if (g.studentId !== undefined && g.courseId !== undefined) {
        return { studentId: Number(g.studentId), courseId: Number(g.courseId), grade: Number(g.grade ?? 0) };
      }
      // legacy { student: 'Name' or email, course: 'CourseName', grade: '90' }
      const out = { studentId: null, courseId: null, grade: Number(g.grade ?? g.value ?? g.score ?? 0) };
      if (g.student !== undefined) {
        const st = students.find(s => s.email === g.student || s.name === g.student);
        if (st) out.studentId = st.id;
      }
      if (g.course !== undefined) {
        const co = courses.find(c => c.courseName === g.course || c.code === g.course || c.courseName === g.course);
        if (co) out.courseId = co.id;
      }
      // if g has numeric ids as strings
      if (g.studentId !== undefined) out.studentId = Number(g.studentId);
      if (g.courseId !== undefined) out.courseId = Number(g.courseId);
      return out;
    });
  }

  // small XSS escape helper
  function escapeHtml(str) {
    if (str === undefined || str === null) return "";
    return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
  }

  // Navigation wiring
  menuLinks.forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const section = link.getAttribute("data-section");
      // keep highlight
      menuLinks.forEach(l => l.parentElement.classList.remove("active"));
      link.parentElement.classList.add("active");
      sidebar.classList.remove("active");
      if (section) loadSection(section);
    });
  });

  if (logoutBtn) {
    logoutBtn.addEventListener("click", e => {
      e.preventDefault();
      localStorage.removeItem("loggedTeacher");
      window.location.href = "index.html";
    });
  }

  // SECTION LOADER
  function loadSection(section) {
    const raw = loadAllData();
    raw.courses = normalizeCourses(raw.courses || []);
    raw.students = normalizeStudents(raw.students || []);
    raw.grades = normalizeGrades(raw.grades || [], raw.students, raw.courses);

    switch (section) {
      case "dashboard":
        renderDashboard(raw);
        break;
      case "courses":
        renderCourses(raw);
        break;
      case "students":
        renderStudents(raw);
        break;
      case "grades":
        renderGrades(raw);
        break;
      case "reports":
        renderReports(raw);
        break;
      case "profile":
        renderProfile(raw);
        break;
      case "help":
        renderHelp();
        break;
      default:
        contentArea.innerHTML = "<h2>Unknown section</h2>";
    }
  }

  // DASHBOARD
  function renderDashboard(all) {
    // update counters in your existing dashboard elements if present
    if (document.getElementById("courseCount")) document.getElementById("courseCount").textContent = all.courses.length;
    if (document.getElementById("studentCount")) document.getElementById("studentCount").textContent = all.students.length;

    contentArea.innerHTML = `
      <h2>Welcome, Teacher</h2>
      <p><strong style="color:blue;">My dashboard overview</strong></p>
      <div class="stats-container">
        <div class="card"><h3 style="color:orange;">Total Courses</h3><p>${all.courses.length}</p></div>
        <div class="card"><h3 style="color:red;">Total Students</h3><p>${all.students.length}</p></div>
        <div class="card"><h3 style="color:green;">Total Grades</h3><p>${all.grades.length}</p></div>
      </div>
    `;
  }

  // COURSES CRUD
  function renderCourses(all) {
    contentArea.innerHTML = `
      <h2>Manage Courses</h2>
      <button id="addCourseBtn" class="add-btn">+ Add Course</button>
      <table class="table">
        <thead>
          <tr><th>S/N</th><th>Course Name</th><th>Code</th><th>Credits</th><th>Action</th></tr>
        </thead>
        <tbody id="courseList"></tbody>
      </table>
    `;
    const tbody = document.getElementById("courseList");
    tbody.innerHTML = "";
    all.courses.forEach((c, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${c.id}</td>
        <td>${escapeHtml(c.courseName)}</td>
        <td>${escapeHtml(c.code || "")}</td>
        <td>${escapeHtml(String(c.credits ?? ""))}</td>
        <td>
          <button class="edit-course" data-index="${i}">Edit</button>
          <button class="delete-course" data-index="${i}" style="background:red;color:#fff">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    document.getElementById("addCourseBtn").addEventListener("click", () => showCourseForm(all));
    tbody.querySelectorAll(".edit-course").forEach(btn => btn.addEventListener("click", (e) => showCourseForm(all, Number(e.currentTarget.dataset.index))));
    tbody.querySelectorAll(".delete-course").forEach(btn => btn.addEventListener("click", (e) => {
      const idx = Number(e.currentTarget.dataset.index);
      if (!confirm("Delete this course? This will remove course from students and grades.")) return;
      const removed = all.courses.splice(idx, 1)[0];
      // remove from students enrolledCourses
      all.students.forEach(s => {
        if (Array.isArray(s.enrolledCourses)) s.enrolledCourses = s.enrolledCourses.filter(cid => cid !== removed.id);
      });
      // remove grades associated with this course
      all.grades = all.grades.filter(g => (g.courseId ?? null) !== removed.id);
      saveAllData(all);
      renderCourses(all);
    }));
  }

  function showCourseForm(all, index = null) {
    const editing = index !== null;
    const course = editing ? all.courses[index] : { courseName: "", code: "", credits: "" };
    contentArea.innerHTML = `
      <h2>${editing ? "Edit" : "Add"} Course</h2>
      <form id="courseForm">
        <label>Course Name</label><input id="c_name" type="text" value="${escapeHtml(course.courseName)}" required/>
        <label>Course Code</label><input id="c_code" type="text" value="${escapeHtml(course.code || "")}" />
        <label>Credits</label><input id="c_credits" type="number" min="0" value="${escapeHtml(String(course.credits ?? ""))}" />
        <div style="margin-top:12px;">
          <button type="submit">${editing ? "Update" : "Add"}</button>
          <button type="button" id="cancelCourse">Cancel</button>
        </div>
      </form>
    `;
    document.getElementById("cancelCourse").addEventListener("click", () => renderCourses(all));
    document.getElementById("courseForm").addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById("c_name").value.trim();
      const code = document.getElementById("c_code").value.trim();
      const creditsVal = document.getElementById("c_credits").value;
      const credits = creditsVal === "" ? null : Number(creditsVal);
      if (!name) { alert("Course name required"); return; }

      if (editing) {
        all.courses[index] = { ...all.courses[index], courseName: name, code, credits };
      } else {
        const newId = (all.courses.length ? Math.max(...all.courses.map(c => Number(c.id || 0))) : 0) + 1;
        all.courses.push({ id: newId, courseName: name, code, credits });
      }
      saveAllData(all);
      renderCourses(all);
    });
  }

  // STUDENTS CRUD
  function renderStudents(all) {
    contentArea.innerHTML = `
      <h2>Manage Students</h2>
      <button id="addStudentBtn" class="add-btn">+ Add Student</button>
      <table class="table">
        <thead>
          <tr><th>S/N</th><th>Name</th><th>Email</th><th>Enrolled Courses</th><th>Action</th></tr>
        </thead>
        <tbody id="studentList"></tbody>
      </table>
    `;
    const tbody = document.getElementById("studentList");
    tbody.innerHTML = "";
    all.students.forEach((s, i) => {
      const enrolledNames = (s.enrolledCourses || []).map(cid => {
        const co = all.courses.find(c => Number(c.id) === Number(cid));
        return co ? (co.courseName || co.code) : `#${cid}`;
      }).join(", ");
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${s.id ?? (i+1)}</td>
        <td>${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.email)}</td>
        <td>${escapeHtml(enrolledNames)}</td>
        <td>
          <button class="edit-student" data-index="${i}">Edit</button>
          <button class="delete-student" data-index="${i}" style="background:red;color:#fff">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    document.getElementById("addStudentBtn").addEventListener("click", () => showStudentForm(all));
    tbody.querySelectorAll(".edit-student").forEach(btn => btn.addEventListener("click", e => showStudentForm(all, Number(e.currentTarget.dataset.index))));
    tbody.querySelectorAll(".delete-student").forEach(btn => btn.addEventListener("click", e => {
      const idx = Number(e.currentTarget.dataset.index);
      if (!confirm("Delete this student? This will remove their grades too.")) return;
      const removed = all.students.splice(idx, 1)[0];
      // remove grades for this student
      all.grades = all.grades.filter(g => (g.studentId ?? null) !== removed.id);
      saveAllData(all);
      renderStudents(all);
    }));
  }

  function showStudentForm(all, index = null) {
    const editing = index !== null;
    const student = editing ? all.students[index] : { name: "", email: "", enrolledCourses: [] };
    const courseCheckboxes = all.courses.map(c => {
      const checked = (student.enrolledCourses || []).includes(c.id) ? "checked" : "";
      return `<label style="display:block;margin:6px 0;"><input type="checkbox" name="enrolled" value="${c.id}" ${checked}/> ${escapeHtml(c.courseName)}</label>`;
    }).join("") || "<p>No courses available</p>";

    contentArea.innerHTML = `
      <h2>${editing ? "Edit" : "Add"} Student</h2>
      <form id="studentForm">
        <label>Name</label><input id="s_name" type="text" value="${escapeHtml(student.name)}" required/>
        <label>Email</label><input id="s_email" type="email" value="${escapeHtml(student.email)}" required/>
        <label>Enrolled Courses</label><div id="courseCheckboxWrap">${courseCheckboxes}</div>
        <div style="margin-top:12px;">
          <button type="submit">${editing ? "Update" : "Add"}</button>
          <button type="button" id="cancelStudent">Cancel</button>
        </div>
      </form>
    `;

    document.getElementById("cancelStudent").addEventListener("click", () => renderStudents(all));
    document.getElementById("studentForm").addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById("s_name").value.trim();
      const email = document.getElementById("s_email").value.trim();
      const checked = Array.from(document.querySelectorAll("#courseCheckboxWrap input[name='enrolled']:checked")).map(cb => Number(cb.value));
      if (!name || !email) { alert("Name and email required"); return; }
      if (editing) {
        all.students[index] = { ...all.students[index], name, email, enrolledCourses: checked };
      } else {
        const newId = (all.students.length ? Math.max(...all.students.map(s => Number(s.id || 0))) : 0) + 1;
        all.students.push({ id: newId, name, email, enrolledCourses: checked });
      }
      saveAllData(all);
      renderStudents(all);
    });
  }

  // GRADES CRUD
  function renderGrades(all) {
    contentArea.innerHTML = `
      <h2>Manage Grades</h2>
      <button id="addGradeBtn" class="add-btn">+ Add Grade</button>
      <table class="table">
        <thead><tr><th>S/N</th><th>Student</th><th>Course</th><th>Grade</th><th>Action</th></tr></thead>
        <tbody id="gradeList"></tbody>
      </table>
    `;
    const tbody = document.getElementById("gradeList");
    tbody.innerHTML = "";

    // Rebuild normalized list for display
    const normalized = all.grades.map((g) => {
      if (g.studentId !== undefined && g.courseId !== undefined) return { studentId: g.studentId, courseId: g.courseId, grade: Number(g.grade) };
      // legacy
      const st = all.students.find(s => s.email === g.student || s.name === g.student);
      const co = all.courses.find(c => c.courseName === g.course || c.code === g.course || c.name === g.course);
      return { studentId: st ? st.id : null, courseId: co ? co.id : null, grade: Number(g.grade ?? g.value ?? 0), _orig: g };
    });

    normalized.forEach((g, i) => {
      const stu = all.students.find(s => s.id === g.studentId) || {};
      const co = all.courses.find(c => c.id === g.courseId) || {};
      const sName = stu.name || (g._orig && g._orig.student) || "Unknown";
      const cName = co.courseName || (g._orig && g._orig.course) || `#${g.courseId || "?"}`;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${i+1}</td>
        <td>${escapeHtml(sName)}</td>
        <td>${escapeHtml(cName)}</td>
        <td>${escapeHtml(String(g.grade))}</td>
        <td>
          <button class="edit-grade" data-index="${i}">Edit</button>
          <button class="delete-grade" data-index="${i}" style="background:red;color:#fff">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    document.getElementById("addGradeBtn").addEventListener("click", () => showGradeForm(all));
    tbody.querySelectorAll(".edit-grade").forEach(btn => btn.addEventListener("click", e => showGradeForm(all, Number(e.currentTarget.dataset.index))));
    tbody.querySelectorAll(".delete-grade").forEach(btn => btn.addEventListener("click", e => {
      const idx = Number(e.currentTarget.dataset.index);
      if (!confirm("Delete this grade?")) return;
      // remove grade carefully: try to remove matching underlying entry
      const norm = all.grades.map((g) => {
        if (g.studentId !== undefined && g.courseId !== undefined) return { studentId: g.studentId, courseId: g.courseId, grade: Number(g.grade) };
        const st = all.students.find(s => s.email === g.student || s.name === g.student);
        const co = all.courses.find(c => c.courseName === g.course || c.code === g.course || c.name === g.course);
        return { studentId: st ? st.id : null, courseId: co ? co.id : null, grade: Number(g.grade ?? g.value ?? 0) };
      });
      if (norm.length === all.grades.length) {
        all.grades.splice(idx, 1);
      } else {
        // fallback: find match
        const target = norm[idx];
        const found = all.grades.findIndex(g => {
          const sg = g.studentId ?? (all.students.find(s => s.email === g.student || s.name === g.student)?.id);
          const cg = g.courseId ?? (all.courses.find(c => c.courseName === g.course || c.name === g.course || c.code === g.course)?.id);
          const gg = Number(g.grade ?? g.value ?? g.score ?? 0);
          return sg === target.studentId && cg === target.courseId && gg === target.grade;
        });
        if (found > -1) all.grades.splice(found, 1);
      }
      saveAllData(all);
      renderGrades(all);
    }));
  }

  function showGradeForm(all, index = null) {
    const editing = index !== null;
    // build options
    const studentOptions = all.students.map(s => `<option value="${s.id}" ${editing ? "" : ""}>${escapeHtml(s.name)}</option>`).join("");
    const courseOptions = all.courses.map(c => `<option value="${c.id}">${escapeHtml(c.courseName)}</option>`).join("");

    // if editing, prefill values by reconstructing normalized
    let pre = { studentId: "", courseId: "", grade: "" };
    if (editing) {
      const normalized = all.grades.map((g) => {
        if (g.studentId !== undefined && g.courseId !== undefined) return { studentId: g.studentId, courseId: g.courseId, grade: Number(g.grade) };
        const st = all.students.find(s => s.email === g.student || s.name === g.student);
        const co = all.courses.find(c => c.courseName === g.course || c.code === g.course || c.name === g.course);
        return { studentId: st ? st.id : null, courseId: co ? co.id : null, grade: Number(g.grade ?? g.value ?? 0), _orig: g };
      });
      const obj = normalized[index] || {};
      pre = { studentId: obj.studentId || "", courseId: obj.courseId || "", grade: obj.grade || "" };
    }

    contentArea.innerHTML = `
      <h2>${editing ? "Edit" : "Add"} Grade</h2>
      <form id="gradeForm">
        <label>Student</label>
        <select id="gradeStudent" required>
          <option value="">Select student</option>
          ${all.students.map(s => `<option value="${s.id}" ${Number(pre.studentId) === Number(s.id) ? "selected" : ""}>${escapeHtml(s.name)}</option>`).join("")}
        </select>

        <label>Course</label>
        <select id="gradeCourse" required>
          <option value="">Select course</option>
          ${all.courses.map(c => `<option value="${c.id}" ${Number(pre.courseId) === Number(c.id) ? "selected" : ""}>${escapeHtml(c.courseName)}</option>`).join("")}
        </select>

        <label>Grade</label>
        <input id="gradeValue" type="number" min="0" max="100" value="${escapeHtml(String(pre.grade || ""))}" required />

        <div style="margin-top:12px;">
          <button type="submit">${editing ? "Update" : "Save"}</button>
          <button type="button" id="cancelGrade">Cancel</button>
        </div>
      </form>
    `;

    document.getElementById("cancelGrade").addEventListener("click", () => renderGrades(all));
    document.getElementById("gradeForm").addEventListener("submit", e => {
      e.preventDefault();
      const sId = Number(document.getElementById("gradeStudent").value);
      const cId = Number(document.getElementById("gradeCourse").value);
      const val = Number(document.getElementById("gradeValue").value);
      if (!sId || !cId || Number.isNaN(val)) { alert("All fields are required"); return; }

      if (editing) {
        // try to update an existing normalized object positionally when possible
        const normalized = all.grades.map((g) => {
          if (g.studentId !== undefined && g.courseId !== undefined) return { studentId: g.studentId, courseId: g.courseId, grade: Number(g.grade) };
          const st = all.students.find(s => s.email === g.student || s.name === g.student);
          const co = all.courses.find(c => c.courseName === g.course || c.name === g.course || c.code === g.course);
          return { studentId: st ? st.id : null, courseId: co ? co.id : null, grade: Number(g.grade ?? g.value ?? 0) };
        });
        if (normalized.length === all.grades.length) {
          // positional update
          all.grades[index] = { studentId: sId, courseId: cId, grade: val };
        } else {
          // fallback - find first matching by index mapping or replace underlying index if present
          all.grades[index] = { studentId: sId, courseId: cId, grade: val };
        }
      } else {
        all.grades.push({ studentId: sId, courseId: cId, grade: val });
      }
      saveAllData(all);
      renderGrades(all);
    });
  }

  // REPORTS
  function renderReports(all) {
    contentArea.innerHTML = `
      <h2>Reports</h2>
      <canvas id="reportChart"></canvas>
    `;
    const grades = all.grades.map(g => {
      if (g.studentId !== undefined && g.courseId !== undefined) return { studentId: g.studentId, courseId: g.courseId, grade: Number(g.grade) };
      const st = all.students.find(s => s.email === g.student || s.name === g.student);
      const co = all.courses.find(c => c.courseName === g.course || c.code === g.course || c.name === g.course);
      return { studentId: st ? st.id : null, courseId: co ? co.id : null, grade: Number(g.grade ?? g.value ?? 0) };
    });

    const courseIds = Array.from(new Set(grades.map(g => g.courseId).filter(Boolean)));
    const labels = courseIds.map(id => {
      const c = all.courses.find(x => x.id === id);
      return c ? (c.courseName || c.code) : `#${id}`;
    });
    const averages = courseIds.map(id => {
      const list = grades.filter(g => g.courseId === id).map(g => Number(g.grade));
      if (!list.length) return 0;
      return Math.round((list.reduce((a,b)=>a+b,0)/list.length) * 10)/10;
    });

    const ctx = document.getElementById("reportChart").getContext("2d");
    if (window._teacherReportChart) try { window._teacherReportChart.destroy(); } catch(e){}
    window._teacherReportChart = new Chart(ctx, {
      type: "bar",
      data: { labels, datasets: [{ label: "Average Grade", data: averages, backgroundColor: labels.map(()=> "#415a77") }] },
      options: { responsive: true, scales: { y: { beginAtZero: true, suggestedMax: 100 } } }
    });
  }

  // PROFILE
  function renderProfile(all) {
    // Prefill with loggedTeacher if available, else use first admin
    const logged = JSON.parse(localStorage.getItem("loggedTeacher") || "null");
    const admin = logged || (all.admins && all.admins[0]) || { name: "", email: "" };

    contentArea.innerHTML = `
      <h2>Edit Profile</h2>
      <form id="profileForm">
        <label>Name</label><input id="p_name" type="text" value="${escapeHtml(admin.name || "")}" required/>
        <label>Email</label><input id="p_email" type="email" value="${escapeHtml(admin.email || "")}" required/>
        <div style="margin-top:12px;">
          <button type="submit">Save</button>
          <button type="button" id="cancelProfile">Cancel</button>
        </div>
      </form>
    `;
    document.getElementById("cancelProfile").addEventListener("click", () => loadSection("dashboard"));
    document.getElementById("profileForm").addEventListener("submit", e => {
      e.preventDefault();
      const name = document.getElementById("p_name").value.trim();
      const email = document.getElementById("p_email").value.trim();
      if (!name || !email) { alert("Name & email required"); return; }
      // save to loggedTeacher and edugradeData.admins if present
      localStorage.setItem("loggedTeacher", JSON.stringify({ name, email }));
      if (localStorage.getItem("edugradeData")) {
        try {
          const obj = JSON.parse(localStorage.getItem("edugradeData"));
          obj.admins = obj.admins || [];
          if (obj.admins.length) {
            obj.admins[0].name = name;
            obj.admins[0].email = email;
          } else {
            obj.admins.push({ name, email });
          }
          localStorage.setItem("edugradeData", JSON.stringify(obj));
        } catch(e){}
      } else {
        const admins = JSON.parse(localStorage.getItem("admins") || "[]");
        if (admins.length) { admins[0].name = name; admins[0].email = email; }
        else admins.push({ name, email });
        localStorage.setItem("admins", JSON.stringify(admins));
      }
      alert("Profile saved");
      loadSection("dashboard");
    });
  }

  function renderHelp() {
    contentArea.innerHTML = `
      <h2>Help & Support</h2>
      <p>Need support? Email: <a href="mailto:indexprolific@gmail.com">indexprolific@gmail.com</a></p>
      <p>Phone: <a href="tel:+2348133274250">+234 813 327 4250</a></p>
    `;
  }

  // initial load = dashboard
  loadSection("dashboard");
});
