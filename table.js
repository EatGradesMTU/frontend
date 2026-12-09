const ctx = document.getElementById('chart');
const courseSearch = document.getElementById('searchBar');

const searchButton = document.getElementById('searchButton');

const medianElement = document.getElementById('median');
const totalElement = document.getElementById('total');

const semesterDropdown = document.getElementById('semester');
const professorDropdown = document.getElementById('professor');
const sectionDropdown = document.getElementById('section');

const dataLink = document.getElementById('rawData');

const semesters = ["Fall_2019", "Spring_2020", "Summer_2020", "Fall_2020", "Spring_2021", "Summer_2021", "Fall_2021", "Spring_2022", "Summer_2022", "Fall_2022", "Spring_2023", "Summer_2023", "Fall_2023", "Spring_2024", "Summer_2024", "Fall_2024", "Spring_2025", "Summer_2025", "Fall_2025","Spring_2026","Summer_2026"];

const url = "https://api.eatgradesmtu.com"

Chart.defaults.borderColor = "#B9BBBD";

var chart;
var persistent_data;
var persistent_subject = "MA";
var persistent_course = "1161";

const plugin = {
  id: 'customCanvasBackgroundColor',
  beforeDraw: (chart, args, options) => {
    const {ctx} = chart;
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
async function parseData(subject, course, filter) {
  try {
    subject = subject.toUpperCase();
    console.log("Started calling data");
    const response = await fetch(`${url}/sheet/${subject}-${course}/${filter}`);

    dataLink.href = `${url}/sheet/${subject}-${course}/${filter}`;

    if(!response.ok) {
      throw new Error("FAILED TO RETREIVE FROM BACKEND");
    }

    var result = new Map(Object.entries(await response.json()));
    result = new Map(result.entries().toArray().sort()); // Sort map so median isnt messed up
    persistent_data = result;

    // Clean dropdown results and get data
    if (filter[0] != 'i') {
      // Professor
      while (professorDropdown.children.length > 1) {
        professorDropdown.removeChild(professorDropdown.children[1]);
      } 

      const professorResponse = await fetch(`${url}/sheet/${subject}-${course}/getInstructors`);

      if(!professorResponse.ok) {
        throw new Error("FAILED TO RETREIVE FROM BACKEND");
      }

      const professors = new Map(Object.entries(await professorResponse.json()));

      for (entry of professors.entries()) {
        const para = document.createElement(`option`);
        para.innerText = entry[1];
        para.id = entry[0];
        professorDropdown.appendChild(para);
      }
    }
    
      // Section
      while (sectionDropdown.children.length > 1) {
        sectionDropdown.removeChild(sectionDropdown.children[1]);
      } 

      const sectionResponse = await fetch(`${url}/sheet/${subject}-${course}/getSections`);

      if(!sectionResponse.ok) {
        throw new Error("FAILED TO RETREIVE FROM BACKEND");
      }

      const sections = new Map(Object.entries(await sectionResponse.json()));

      for (entry of sections.entries()) {
        const para = document.createElement(`option`);
        para.innerText = entry[1];
        para.id = entry[0];
        sectionDropdown.appendChild(para);
      }

      // Semester
    if (filter[0] != 's' || filter === 's=Sum') {
      while (semesterDropdown.children.length > 1) {
        semesterDropdown.removeChild(semesterDropdown.children[1]);
      }

      for (i = 0; i < semesters.length; i++) {
        const semesterResponse = await fetch(`${url}/sheet/${subject}-${course}/s=${semesters[i]}`);

        if(!semesterResponse.ok) {
          throw new Error("FAILED TO RETREIVE FROM BACKEND");
        }
        
        try {
          const semesterData = new Map(Object.entries(await semesterResponse.json()));

          const para = document.createElement(`option`);
          para.innerText = semesters[i];
          para.id = i;
          semesterDropdown.appendChild(para);
        } catch(error) {

        }
      }
    }
    // Convert values into integers
    for (entry of result.entries()) {
      result.set(entry[0], parseInt(entry[1]));
    }
    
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

    // Total
    const totalGrades = Math.sumPrecise(gradeData);
    const totalStudents = Math.sumPrecise(result.values().toArray());

    // Median
    var median;
    var i = 0;
    for(entry of result.entries()) {
      i += entry[1];
      if (i > totalGrades / 2) {
        median = entry[0];
        break;
      }
    }

    medianElement.innerHTML = "Median Grade: "+median;
    totalElement.innerHTML = "Total Students: "+totalStudents;

    drawChart(gradeData, `${subject}${course}`);
    console.log(result);

    persistent_course = course;
    persistent_subject = subject;

  } catch (error) {
    console.error(error.message);
    chart.destroy();
  }
}

professorDropdown.addEventListener('change', (event) => {
  console.log(professorDropdown.value);
  if (professorDropdown.value === 'option2') {
    parseData(persistent_subject, persistent_course, `s=Sum`);
  } else {
    parseData(persistent_subject, persistent_course, `i=${professorDropdown.value}`);
  }
});

semesterDropdown.addEventListener('change', (event) => {
  console.log(semesterDropdown.value);
  if (semesterDropdown.value === 'option1') {
    parseData(persistent_subject, persistent_course, `s=Sum`);
  } else {
    parseData(persistent_subject, persistent_course, `s=${semesterDropdown.value}`);
  }
});

searchButton.addEventListener('click', (event) => {
  console.log("STARTED PULLING COURSE DATA");
  console.log(courseSearch.value);
  var result = courseSearch.value.match(/[A-Za-z]+|\d+/g); //Splits the string from letters and numbers
  parseData(result[0], result[1], 's=Sum');
});
