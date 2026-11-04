const ctx = document.getElementById('chart');
const courseSearch = document.getElementById('searchBar');

const searchButton = document.getElementById('searchButton');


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
    const result = await response.json();
    persistent_data = result;
    
    gradeData = Array(8);
    gradeData[0] = result["A"];
    gradeData[1] = result["AB"];
    gradeData[2] = result["B"];
    gradeData[3] = result["BC"];
    gradeData[4] = result["C"];
    gradeData[5] = result["CD"];
    gradeData[6] = result["D"];
    gradeData[7] = result["F"];


    drawChart(gradeData, `${subject}${course}`);
    console.log(result);

  } catch (error) {
    chart.destroy();
    console.error(error.message);
  }

  
}

searchButton.addEventListener('click', (event) => {
  console.log("STARTED PULLING COURSE DATA");
  console.log(courseSearch.value);
  var result = courseSearch.value.match(/[A-Za-z]+|\d+/g); //Splits the string from letters and numbers
  parseData(result[0], result[1])
});
