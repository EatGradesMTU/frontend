const ctx = document.getElementById('chart');
const courseSearch = document.getElementById('searchBar');

const searchButton = document.getElementById('searchButton');

const medianElement = document.getElementById('median');
const totalElement = document.getElementById('total');
const cNameElement = document.getElementById('courseNameDynamic')

const semesterDropdown = document.getElementById('semester');
const professorDropdown = document.getElementById('professor');
const sectionDropdown = document.getElementById('section');

const dataLink = document.getElementById('rawData');

const url = "https://api.eatgradesmtu.com"

Chart.defaults.borderColor = "#B9BBBD";

var chart;
var persistent_data;
var persistent_subject = "MA";
var persistent_course = "1161";

var dropdown_data = ['All', 'All', 'All'];

const plugin = {
  id: 'customCanvasBackgroundColor',
  beforeDraw: (chart, args, options) => {
    const { ctx } = chart;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = options.color || '#B9BBBD';
    ctx.fillRect(0, 0, chart.width, chart.height);
    ctx.restore();
  }
};

function drawChart(data, course) {
  if (chart != null) { chart.destroy(); }
  chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['A', 'AB', 'B', 'BC', 'C', 'CD', 'D', 'F'],
      datasets: [{
        label: 'Grade Count for ' + course,
        data: data,
        borderWidth: 1,
        backgroundColor: '#655DFF'
      }]
    },
    options: {
      scales: {
        y: {
          beginAtZero: true
        }
      },
      plugins: {
        customCanvasBackgroundColor: {
          color: '#1D1D1D'
        },
        title: {
          display: true,
          text: 'Grade Count',
          color: "#B9BBBD"
        }
      }
    },
    plugins: [plugin]
  });
}



courseSearch.addEventListener('keydown', (event) => {
  if (event.key == 'Enter') {
    chosenCourse = event.currentTarget.value;
    if (persistent_data != null) {
      //parseData(persistent_data, chosenCourse);
    }
  }
});

//Grabs the data from the backend and parses into the correct gradeData array and shows the graph
async function parseData(subject, course, selectedDropdown) {
  try {
    // Clean dropdown results and get data

    // Semester
    if (selectedDropdown !== "semester" && selectedDropdown != "section") {
      // Remove elements from dropdown
      while (semesterDropdown.children.length > 1) {
        semesterDropdown.removeChild(semesterDropdown.children[1]);
      }

      // Get available semesters for a course
      const semesterResponse = await fetch(`${url}/sheet/bySemester/${subject}-${course}`);

      if (!semesterResponse.ok) {
        throw new Error("FAILED TO RETREIVE FROM BACKEND");
      }

      // For every available semester for a course, add it to the dropdown.
      try {
        const semesterData = new Map(Object.entries(await semesterResponse.json()));

        keys = semesterData.keys().toArray();
        keys.sort();

        for (key of keys) {
          if (key === "Sum") { continue; }
          const para = document.createElement(`option`);
          para.innerText = key;
          para.id = i;
          semesterDropdown.appendChild(para);
        }
      } catch (error) {

      }
      // Update dropdown data
      dropdown_data[0] = 'All';
    }
    // Professor
    if (selectedDropdown !== "professor") {
      // Remove elements from dropdown
      while (professorDropdown.children.length > 1) {
        professorDropdown.removeChild(professorDropdown.children[1]);
      }

      // Get all instructors for a course
      const professorResponse = await fetch(`${url}/sheet/${subject}-${course}/getInstructors`);

      if (!professorResponse.ok) {
        throw new Error("FAILED TO RETREIVE FROM BACKEND");
      }

      const professors = new Map(Object.entries(await professorResponse.json()));

      // FOr every instructor teaching a course, add them to the dropdown.
      for (entry of professors.entries()) {
        const para = document.createElement(`option`);
        para.innerText = entry[1];
        para.id = entry[0];
        professorDropdown.appendChild(para);
      }

      // Update dropdown data
      dropdown_data[1] = 'All';
    }

    // Section
    if (selectedDropdown !== "section") {
      // Remove elements from dropdown
      while (sectionDropdown.children.length > 1) {
        sectionDropdown.removeChild(sectionDropdown.children[1]);
      }

      // Get all sections for a given course.
      const sectionResponse = await fetch(`${url}/sheet/${subject}-${course}/getSections`);

      if (!sectionResponse.ok) {
        throw new Error("FAILED TO RETREIVE FROM BACKEND");
      }

      const sections = new Map(Object.entries(await sectionResponse.json()));
      // Sort correctly with a manual sort function.
      const entries = sections.entries().toArray().sort((a, b) => a[1].localeCompare(a[2]));

      // For every section that takes place during the semester chosen, add it to the dropdown.
      for (entry of entries) {
        var splitEntry = entry[1].split(':');
        if (splitEntry[0] === dropdown_data[0]) {
          const para = document.createElement(`option`);
          para.innerText = splitEntry[1];
          para.id = splitEntry[0];
          sectionDropdown.appendChild(para);
        }
      }

      // Update dropdown data
      dropdown_data[2] = 'All';
    }

    console.log("Started calling data");

    // If filter is set to nothing, then look for all data for a given course.
    var filter = 's=Sum';

    if (dropdown_data[0] !== 'All') {
      if (dropdown_data[2] !== 'All') {
        // Get section:
        filter = `s=${dropdown_data[0]}/sect=${dropdown_data[2]}`
        console.log(filter);
      } else {
        // Get semester:
        filter = `s=${dropdown_data[0]}`
      }
    } else if (dropdown_data[1] !== 'All') {
      // Get professor:
      filter = `i=${dropdown_data[1]}`
    }

    // Get the API link for the data
    const response = await fetch(`${url}/sheet/${subject}-${course}/${filter}`);

    dataLink.href = `${url}/sheet/${subject}-${course}/${filter}`;

    if (!response.ok) {
      throw new Error("FAILED TO RETREIVE FROM BACKEND");
    }

    var result = new Map(Object.entries(await response.json()));
    result = new Map(result.entries().toArray().sort()); // Sort map so median isnt messed up
    persistent_data = result;

    // Convert values into integers
    for (entry of result.entries()) {
      result.set(entry[0], parseInt(entry[1]));
    }

    // Map the gradeData array to the grades.
    gradeData = Array(8);
    gradeData[0] = result.get("A");
    gradeData[1] = result.get("AB");
    gradeData[2] = result.get("B");
    gradeData[3] = result.get("BC");
    gradeData[4] = result.get("C");
    gradeData[5] = result.get("CD");
    gradeData[6] = result.get("D");
    gradeData[7] = result.get("F");

    // Clean gradeData
    for (i = 0; i < 8; i++) {
      if (gradeData[i] === undefined) { gradeData[i] = 0; }
    }

    // Calculate Total
    const totalGrades = Math.sumPrecise(gradeData);
    const totalStudents = Math.sumPrecise(result.values().toArray());

    // Calculate Median
    var median;
    var i = 0;
    for (entry of result.entries()) {
      i += entry[1];
      if (i > totalGrades / 2) {
        median = entry[0];
        break;
      }
    }

    // Update the median and total text.
    medianElement.innerHTML = "Median Grade: " + median;
    totalElement.innerHTML = "Total Students: " + totalStudents;

    // Update the course name text.
    const cName = await fetch(`${url}/sheet/${subject}-${course}/getName`);
    if (!cName.ok) {
      throw new Error("FAILED TO RETREIVE FROM BACKEND");
    }
    var cNameResult = (await cName.text());
    cNameElement.innerHTML = cNameResult;

    // Draw the chart
    drawChart(gradeData, `${subject}${course}`);

    // Set persistent variables so the method can be called again with dropdowns.
    persistent_course = course;
    persistent_subject = subject;

  } catch (error) {
    // Do not render the chart when an error is found.
    console.error(error.message);
    chart.destroy();
  }
}

// Change dropdown data for semester when the dropdown is changed, then parseData as usual.
semesterDropdown.addEventListener('change', (event) => {
  if (semesterDropdown.value === 'option1') {
    dropdown_data[0] = 'All';
    parseData(persistent_subject, persistent_course, "semester");
  } else {
    dropdown_data[0] = semesterDropdown.value;
    parseData(persistent_subject, persistent_course, "semester");
  }
});

// Change dropdown data for professor when the dropdown is changed, then parseData as usual.
professorDropdown.addEventListener('change', (event) => {
  if (professorDropdown.value === 'option2') {
    dropdown_data[1] = 'All';
    parseData(persistent_subject, persistent_course, "professor");
  } else {
    dropdown_data[1] = professorDropdown.value;
    parseData(persistent_subject, persistent_course, "professor");
  }
});

// Change dropdown data for section when the dropdown is changed, then parseData as usual.
sectionDropdown.addEventListener('change', (event) => {
  if (sectionDropdown.value === 'option3') {
    dropdown_data[2] = 'All';
    parseData(persistent_subject, persistent_course, "section");
  } else {
    dropdown_data[2] = sectionDropdown.value;
    parseData(persistent_subject, persistent_course, "section");
  }
});

// Change the course and update the graph when the course search button is clicked.
searchButton.addEventListener('click', (event) => {
  console.log("STARTED PULLING COURSE DATA");
  var result = courseSearch.value.match(/[A-Za-z]+|\d+/g); //Splits the string from letters and numbers
  parseData(result[0], result[1], "none");
});
