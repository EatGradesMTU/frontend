const ctx = document.getElementById('chart');
const courseSearch = document.getElementById('searchBar');

const searchButton = document.getElementById('searchButton');

const medianElement = document.getElementById('median');
const totalElement = document.getElementById('total');

const url = "https://api.eatgradesmtu.com"

Chart.defaults.borderColor = "#B9BBBD";

var chosenCourse = "Zoology";
var chart;
var persistent_data;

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
async function parseData(subject, course) {
  try {
    console.log("Started calling data");
    const response = await fetch(`${url}/sheet/${subject}/${course}`);

    if(!response.ok) {
      throw new Error("FAILED TO RETREIVE FROM BACKEND");
    }

    var result = new Map(Object.entries(await response.json()));
    result = new Map(result.entries().toArray().sort()); // Sort map so median isnt messed up
    persistent_data = result;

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
    console.log(gradeData);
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

  } catch (error) {
    console.error(error.message);
    chart.destroy();
  }
}

searchButton.addEventListener('click', (event) => {
  console.log("STARTED PULLING COURSE DATA");
  console.log(courseSearch.value);
  var result = courseSearch.value.match(/[A-Za-z]+|\d+/g); //Splits the string from letters and numbers
  parseData(result[0], result[1])
});
