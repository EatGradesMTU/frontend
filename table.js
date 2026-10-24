const ctx = document.getElementById('chart');
const input = document.getElementById('fileInput');
const courseSearch = document.getElementById('searchBar');
Chart.defaults.borderColor = "#B9BBBD";

var chosenCourse = "Zoology";
var chart;
var persistent_data;

function reader(file, ci) {
  const fr = new FileReader();
  fr.onload = () => ci(null, fr.result);
  fr.onerror = (err) => ci(err);
  fr.readAsText(file);
}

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

function parseData(data, course) {
  const lines = data.split("\n");
  var gradeData = new Array(8);
  gradeData = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const line in lines) {
    const row = lines[line].split("\t");
    // Filter out data by course
    if (row[3].toUpperCase() === course.toUpperCase()) {
      switch (row[6]) {
        case "A":
          gradeData[0] += parseInt(row[7]);
          break;
        case "AB":
          gradeData[1] += parseInt(row[7]);
          break;
        case "B":
          gradeData[2] += parseInt(row[7]);
          break;
        case "BC":
          gradeData[3] += parseInt(row[7]);
          break;
        case "C":
          gradeData[4] += parseInt(row[7]);
          break;
        case "CD":
          gradeData[5] += parseInt(row[7]);
          break;
        case "D":
          gradeData[6] += parseInt(row[7]);
          break;
        case "F":
          gradeData[7] += parseInt(row[7]);
          break;
      }
    }
  }
  drawChart(gradeData, course);
}

courseSearch.addEventListener('keydown', (event) => {
  if (event.key == 'Enter') {
    chosenCourse = event.currentTarget.value;
    if (persistent_data != null) {
      parseData(persistent_data, chosenCourse);
    }
  }
});

input.addEventListener('change', (event) => {
  // Read file
  let data = event.target.files[0];
  reader(data, (err, res) => {
    persistent_data = res;
    parseData(res, chosenCourse);
  })
});