/*-----------------------------------------------------------------------------*/
// Function 1: To Reformat the Date 
function dateFormatter(date) {
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');
    formattedDate = `${year}-${month}-${day}`;
    return formattedDate;
}
// Function 1 Call: Initial Date Show 
var date = new Date();
var formattedDate = (dateFormatter(date));
var elem = document.getElementById('currDate');
let MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function printDate(){
var Textformatted = `${MON[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
elem.textContent = `Date: ${Textformatted}`;
}
/*-----------------------------------------------------------------------------*/
                     /* Function 2: Fetch Airport JSON*/
const airportObj = {};
const airportCity = {};
const nameCity = {} ;

async function fetchAirport() {
    //call data
    let response = await fetch(`iata.json`);
    const airports = await response.json();
    airports.forEach(airport => {
        airportObj[airport.iata_code] = airport.name;
        nameCity[airport.name] = airport.municipality;
        //because one municipality has multiple airports like london
        if (!airportCity[airport.municipality])
            airportCity[airport.municipality] = [];
        airportCity[airport.municipality].push(airport.iata_code);
    })
}
function getAirportName(iata_code) {
    return airportObj[iata_code];
}
/*---------------------------------------------------------------------*/
                      /*Function 3: Display Contents to Document*/
var toggleStatus = "dept"; //global access
var searchStatus = false; //check if its a search or not.
//get all data first and then perform other ops 
fetchAirport().then(() => {   
    var item3 = document.getElementById("departure");
    item3.style.backgroundColor = "yellow";
// the first default fetch 
    fetchData(searchStatus)
})

function displayData(toggleStatus, Airport, flightNos, time, parkingStand, status) {
    parent = document.getElementById("pcContent");
    const newDiv = document.createElement("div");
    let flightNo = "";

    for (no in flightNos) {
        var flightSpan = `<span id="flightNos" style="padding-right:10px" >${(flightNos[no])['no']}</span>`;
        flightNo += flightSpan;
    }

    var airportList = "";
    for (var airport in Airport) {
        var cityName = nameCity[Airport[airport]]
        var portName = `<span>${cityName} (${Airport[airport]})</span><br>`
        airportList += portName;
    }
    /*if the scheduled time is < curr Time flag it for highlighting*/
    var timeHighlight = null;
    var fTime = new Date(time);

    //to handle edge case like march 31 vs april 1 type case
    if (fTime < date && fTime.getDate() < date.getDate()) {
        timeHighlight = 'orange';
    }
    newDiv.className = 'contentHolder';
    newDiv.innerHTML = `
            <p> <strong>${toggleStatus === "dept" ? "Destination " : "Origin "}(Airport):<br></strong> ${airportList}</p>
            <p><strong>Flight No:</strong> ${flightNo}</p>
            <p><strong>Scheduled Time:</strong> <span style="background-color:${timeHighlight}">${time}</span></p>
            <p id = "terminal">
             <span><strong>${toggleStatus === "arr" ? "Parking Stand" : "Terminal"}</strong>: ${parkingStand?.stand || parkingStand?.terminal || 'N/A'}</span>
             <span><strong>${toggleStatus === "arr" ? "Aisle" : "Hall"}</strong>: ${parkingStand?.hall || parkingStand?.aisle || 'N/A'}</span>
             <span><strong>${toggleStatus === "arr" ? "Stand" : "Gate"}</strong>: ${parkingStand?.stand || parkingStand?.gate || 'N/A'}</span>  
             </p>
            <p id="status"><strong>Status:</strong> ${status}</p>`;
    parent.appendChild(newDiv);
    mobileHandling(newDiv); //create event listeners for each div during creation itself for mobile
};
/*-----------------------------------------------------------------------------*/
                   /*Function 4: Fetch Data Functions*/
//to fetch and store data, and donot refetch until reload 
let cachedDepartures = null;
let cachedArrivals = null;

function fetchData(searchFlag, searchVal = "") {  //if its a request for search 
    //print Date
    printDate();

    if (toggleStatus == "arr") arrival = true;
    else arrival = false;
    let flights = arrival ? cachedArrivals : cachedDepartures;

    if (!searchFlag && flights) {
        displayNormal(flights);
        return;
    }

    fetch(`flight.php?date=${formattedDate}&lang=en&cargo=false&arrival=${arrival}`)
        .then(response => {
            response.json().then(flights => {             
                //allow toggling only when we've fetched Data first
                 var item = document.getElementById("Mover");
                 item.addEventListener('click', togglerFunc);

                if (toggleStatus == 'arr') {
                    cachedArrivals = flights;
                }
                else cachedDepartures = flights;

                if (searchFlag) searchDisplay(flights, searchVal); /*If the call is triggered by search*/

                else {
                    displayNormal(flights);
                }
            })
        })
    .catch(err =>{
        console.error("Couldnt Retrive the Data:", err);
    })
}

function displayNormal(flights) {
    console.log(flights)
    /*pass toggle status, and contents to displayData in each loop*/
    let count = 0;
    /*countMax=20; actually depend on mobile OR pc(to be implemented)*/
    for (let flight of flights) {
         if (count >= 20) break;

        for (let list of flight['list']) {
            if (count >= 20) break;  //only count till 20 ; 

            //NORMAL EXTRACTION OF DATA 
            const fTime = new Date(`${flight['date']}T${list['time']}`)

            /*this is because in normal view there's no way for us to check if the delayed flight is past/future*/
            /*also dep/arr status updates only when flight actually dep/arrives making it a past flight already */
            /*so for normal view, my logic is see if status of delayed flight is updated or not if not its still active*/

            let isPast = flight['date'] < formattedDate ;
            let isPastActive = list['status'] == "" ? true : false ;
            let pastChecker = isPast && isPastActive ;
            if ((fTime < date) && !pastChecker) continue; //dont display if its past data
            else {
                count++;
                const flightNos = list['flight'];
                const time = ` ${list['time']}`;
                const status = list['status'];

                if (toggleStatus == "arr") { //if its asking for arrivalInfo
                    const AirportNo = list['origin'];
                    var originAirport =[];
                    for(no in AirportNo)
                      originAirport.push(getAirportName(AirportNo[no]));
                    const parkingArea = { stand: `${list['stand']}`, hall: `${list['hall']}`, belt: `${list['belt']}` };
                    displayData(toggleStatus, originAirport, flightNos, time, parkingArea, status);
                }

                else {
                    const AirportNo = list['destination'];
                    var destAirport =[];
                    for(no in AirportNo)
                      destAirport.push(getAirportName(AirportNo[no]));
                    const terminalArea = { terminal: `${list['terminal']}`, aisle: `${list['aisle']}`, gate: `${list['gate']}` };
                    displayData(toggleStatus, destAirport, flightNos, time, terminalArea, status);
                }
            }
        }
    }
}
/*-----------------------------------------------------------------------------*/
// Function 5.1: to Fetch content according to the dept/arrival status
function contentRenew() {
    var parent = document.getElementById("pcContent");
    pcContent.innerHTML = "";
    var item = document.getElementById("depOrArr");
    if(searchStatus){
    searchStatus = false;
    searchVal = "";
    var bracket = document.getElementById("insideBracket");
    bracket.innerHTML = `(Next TWENTY Flights)`
    }
    if (toggleStatus == "arr") {
        item.textContent = "Arrival";
       fetchData(false , "")
    }
    else {
        item.textContent = "Departure";
        fetchData(false , "")
    }
}

// Function 5.2: Toggling Functions For Departure Arrival Button
function togglerFunc() {
    var item = document.getElementById("Mover");
    if (toggleStatus == "dept") {
        item.style.animationName = "togglerForward";
        toggleStatus = "arr" //arr for arrivals
        var item2 = document.getElementById("arrival");
        var item3 = document.getElementById("departure");
        item3.style.removeProperty('background-color');
        item2.style.backgroundColor = "yellow";
        contentRenew();
    }
    else {  
        item.style.animationName = "togglerBackward";
        toggleStatus = "dept"  //dept for departure
        var item2 = document.getElementById("arrival");
        var item3 = document.getElementById("departure");
        item2.style.removeProperty('background-color');
        item3.style.backgroundColor = "yellow";
        contentRenew();
    }
}
/*var item = document.getElementById("Mover");
item.addEventListener('click', togglerFunc);*/
/*---------------------------------------------------------------------*/
               /*Function6: Reload Button Click Event*/

var reload = document.getElementById("Reload");
reload.addEventListener('click', () => {
    let parent = document.getElementById("pcContent");
    parent.innerHTML = "";
    cachedDepartures = null;  //removing the cached data
    cachedArrivals = null;
    var bracket = document.getElementById("insideBracket");
    bracket.innerHTML="(Next Twenty Flights)"
    if(searchStatus) //qn doesnt mention when reload,  reload under search context or not
     fetchData(searchStatus, searchVal);
    else
     fetchData(searchStatus)
     
});
/*---------------------------------------------------------------------*/
                    /* Function 7.1: Search Here*/
var search = document.getElementById("searchBox");
search.addEventListener('keydown', (event) => {
    searchStatus = true; 
    if (event.key == "Enter") {
         searchVal = search.value; //global access
        if (searchVal == "") {
            return; //as it is an empty search
        }
        fetchData(searchStatus, searchVal);
    }
})

                /* Function 7.2: searchDisplay*/
function searchDisplay(arr, searchVal) {
    var bracket = document.getElementById("insideBracket");
    searchVal = searchVal.charAt(0).toUpperCase() + searchVal.slice(1).toLowerCase();
    bracket.innerHTML = `(Search: ${searchVal})` ; 
    var iataCodes = airportCity[searchVal];
    let parent = document.getElementById("pcContent");
    parent.innerHTML = "";

    //if no IATA exists from direct municipality map, try to see airport name
    if (iataCodes == undefined) {
        iataCodes = [];
        let lowerSearch = searchVal.toLowerCase();

        for (let [code, name] of Object.entries(airportObj)) {
            if (name.toLowerCase().includes(lowerSearch)) {
                iataCodes.push(code);
            }
        }

        //if still it is zero then no flights exist
        if (iataCodes.length === 0) {
            parent.innerHTML = `<div class="no-results">No flights found matching "${searchVal}"</div>`;
            return
        }
    }
    var count = 0;
    let destOrArr = toggleStatus == 'arr' ? 'origin' : 'destination';

    for (let flight of arr) {  //over the main JSON array
        for (let data of flight['list']) {   //over the elements 
            if (count >= 20) break;
            var Airport = []
            for (let iataCode of iataCodes) {
                if (data[`${destOrArr}`].includes(iataCode)) {
                    count++;
                    var AirportName = getAirportName(iataCode);
                    Airport.push(AirportName);
                    const terminalArea = {
                        terminal: data['terminal'],
                        aisle: data['aisle'],
                        gate: data['gate']
                    };
                    const flightNos = (data['flight']);
                    const time = `${flight['date']} ${data['time']}`;
                    const status = data['status'];
                    displayData(toggleStatus, Airport, flightNos, time, terminalArea, status);
                }
            }
        }
    }
    if (count === 0) {
        parent.innerHTML = `<div class="no-results">No flights found matching "${searchVal}"</div>`;
    }
}
/*-------------------------------------------------------------*/
/*Reset the Search Windows and Listen Reset*/
var reset = document.getElementById("Reset");
reset.addEventListener('click', () => {
    searchStatus = false;
    searchVal = "";
    search.value = "";
    let parent = document.getElementById("pcContent");
    parent.innerHTML = "";
    var bracket = document.getElementById("insideBracket");
    bracket.innerHTML="(Next Twenty Flights)"
    fetchData(searchStatus); /*calling back the original 20 display*/
})
/*-------------------------------------------------------------*/
                    /*Mobile Function*/ 
function mobileHandling(newDiv){

    newDiv.addEventListener('click', (event)=> {
        if(window.innerWidth >= 320 && window.innerWidth<=500) {  
          var terminal =newDiv.querySelector("#terminal");
          var stat = newDiv.querySelector("#status") ;
          if(terminal.style.display == "none" || terminal.style.display ==""){
            terminal.style.display= "block";
            stat.style.display = "block";
            }
          else{
              terminal.style.display= "none";
              stat.style.display = "none";
          }
        }
    })   
} 

/*-------------------------------------------------------------*/
