class ChartMaker {
	static musicalNotes = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11, "Db": 1, "Eb": 3, "Gb": 6, "Ab": 8, "Bb": 10, "B#": 0, "E#": 5, "Cb": 12, "Fb": 4 };
	// static musicalPitches = [["C"],["C#","Db"],["D"],["D#","Eb"],["E"],["F"],["F#","Gb"],["G"],["G#","Ab"],["A"],["A#","Bb"],["B"]]; // pairs are # then b
	static musicalPitches = [["C"],["Db",],["D"],["Eb","D#"],["E"],["F"],["F#","Gb"],["G"],["Ab","G#"],["A"],["Bb","A#"],["B"]]; // pairs are # then 
	static metaKeywords = {"KEYI": true, "KEYO": true, "PTN": false, "TYP": false, "BPM": true, "MTR": true, "TRP": false};	// true meta, false sets
	static setTypes = {"C" : "Chorus", "V" : "Verse", "P" : "Pre-chorus", "I" : "Intro", "O" : "Outro", "B" : "Bridge", "S" : "Solo"};
  
	constructor(songId, songRec) {
		this.songId = songId; 
		this.songRec = songRec;
		this.chartRec = {};
		this.chartRec["title"] = this.songRec["TT"];
		this.chartRec["sets"] = [];
		this.chartRec["messages"] = [];
		this.chartRec["meta"] = {};
		this.errorFlag = false;
		this.chartRec["CHcnv"] = {};
		this.sourceLines = this.songRec["NT"].split("↩️"); //we run it through /r/n if it doesn't split on this
		if (this.sourceLines.length <= 2) {
			this.sourceLines = this.songRec["NT"].split("\r\n");
		}
		this.sourceLineIndex = 0;
		this.currentSetIndex = 0
		this.currentLineIndex = 0
		// console.log(this.sourceLines);
		this.setTable = document.createElement("table"); 
	}
    conjureHTML() {
		this.interpretCode();	// loads songRec and creates chartRec
		return this.renderChart();	// renders chartRec into setTable and returns it
    }
	renderChart() {
		this.currentSetIndex = 0;
		this.chartRec["sets"].forEach((set) => {
			this.displayMetaLine(set);
			this.currentLineIndex = 0;
			set["lines"].forEach((line) => {
				// console.log(`set index is ${this.currentSetIndex}, line index is ${this.currentLineIndex}`);
				this.displayChartLine(set, line);
				this.currentLineIndex += 1;
			});
			this.currentSetIndex += 1;
		}); 
		this.displayMetaLine(null);		//footer meta line at the bottom
		this.chartRec["meta"]["sets"] = this.chartRec["sets"].length;
		return ({"chart": this.setTable, "meta": this.chartRec["meta"], "messages": this.chartRec["messages"]});
	}
	displayMetaLine(set) {
		let row = this.setTable.insertRow();			// row for metadata
		row.style.backgroundColor = "#333";
		let metaTable = document.createElement("table");		// this set identifier and edit button
		metaTable.style.width = "100%";
		let outerDiv = createDiv("outerDiv", "hoverContainer");	// metaRow and span with hoverText
		let mrow = metaTable.insertRow();	// table will only have one row <td> for setID	
		let bpm = this.chartRec["meta"]["BPM"];
		let mtr = this.chartRec["meta"]["MTR"];
		let bpmBox;
		let	exitButton = createButton("exitButton", "pnlButton", null, "❎", "", false, false);
		if (set != null) {
			if (this.currentSetIndex == 0) {
				addTDtoTRtext(this.chartRec["title"], mrow, "chartMeta");
				addTDtoTRtext(`BPM: ${bpm}`, mrow, "chartMeta");
				bpmBox = document.createElement("input");
				bpmBox.type = "text";
				bpmBox.id = bpmBox.name = "bpmBox";
				bpmBox.value = bpm;
				bpmBox.addEventListener("change", (event) => {
					if (Number.isNaN(bpmBox.value)) {
						alert("bpm must be numeric");
					} else if (bpmBox.value < 1 || bpmBox.value > 500) {
						alert("enter a number between 1 and 500");
					} else {
						bpm = bpmBox.value;
					}	
				});
				addTDtoTRnode(bpmBox, mrow, "chartMeta");
				addTDtoTRtext(`Meter: ${mtr}`, mrow, "chartMeta");
				mrow = metaTable.insertRow();	// only if it's the first set, put a title bar at the top
			}
			addTDtoTRnode(exitButton, mrow, "chartMeta");
			addTDtoTRtext(SBdata["constants"]["chartSetTypes"][set["meta"]["TYP"]], mrow, "chartMeta");
			addTDtoTRtext(`Key: ${set["meta"]["displayKey"]}`, mrow, "chartMeta");
		} else {
			addTDtoTRnode(createButton("exitButton", "pnlButton", null, "❎", "", false, false), mrow, "chartMeta");
		}
		exitButton.addEventListener("click", (event) => {
			showDetail(this.songId);	
		});
		let button = createButton(`tempoButton${this.currentSetIndex}`, "pnlButton", null, SBdata["constants"]["icons"]["tempo"], null);
		button.addEventListener("click", (event) => metronomeInterface(this.currentSetIndex, bpm));
		addTDtoTRnode(button, mrow, "chartMeta");
		let change = createButton(`changeTempo${this.currentSetIndex}`, "pnlButton", null, "change", null);
		change.addEventListener("click", (event) => {
			myMetronome.stop();
			$("bpmBox").focus();	
		});	
		addTDtoTRnode(change, mrow, "chartMeta");
		let metronomeOutput = addTDtoTRtext(myMetronome.visual, mrow, "chartMeta");
		metronomeOutput.id = `metronome${this.currentSetIndex}`;
		outerDiv.appendChild(metaTable);
		// outerDiv.appendChild(hoverSpan);
		addTDtoTRnode(outerDiv, row);
	}
	displayChartLine(set, line) {
		let setLineRow = this.setTable.insertRow();			// one row for each line in set, holds lineTable
		if (line === undefined) {
			return false;
		} else if (line.length == 1 && line[0]["M"] == 'X') {
			addTDtoTRnode(document.createElement("hr"), setLineRow);		// no cells, just a <hr>			
			// this.chartRec["linesInColumn"] += 1;
		} else if (line.length > 0) {
			let lineTable = document.createElement("table");  // table of subordinate rows (1, 2, 3, M, and T) for EACH LINE of the set
			let col = document.createElement("td");
			col.style.backgroundColor = (this.currentLineIndex % 2 == 0) ? "#EEE" : "#DDD";
			col.appendChild(lineTable);
			setLineRow.appendChild(col);
			// for each character in pattern, insert a corresponding row in lineTable and fill it
			let lineSeq = "123MBT".split('');
			lineSeq.forEach((code) => {
				if (set["meta"]["PTN"].includes(code)) {
					let row = lineTable.insertRow();
					set["lines"][this.currentLineIndex].forEach((cell, cellIndex) => {
						if (code == "M") {
							let chordName = this.transposeDisplayChord(cell["M"], set["meta"]["TRP"]);
							if (chordName == '0') { chordName = ""};
							let className = "chartMusic";
							if (SBdata["musicConstants"]["tokens"].includes(cell)) {
								if (cell == "?") {
									className = "chartMusic error";
								} else {
									className = "chartMusic token";
								}
							} else {
								className = "chartMusic note";
							}
							addTDtoTRtext(chordName, row, className);
						} else { 
							addTDtoTRtext(cell[code], row, "chartText");
						}
					});
				}
			});
			// this.currentLineIndex += 1;
			// this.chartRec["linesInColumn"] += this.chartRec["sets"][this.currentSetIndex]["meta"]["PTN"].length
			return true;
		}	
	}
	keyWordIncluded(obj, keyWord) {
		// using this vs forEach, they both work
		// console.log(`looking for ${keyWord} in ${obj}`);
		if (Object.keys(obj).includes(keyWord)) {
			return true;
		}
		return false;
	}
	processMetaLine(sourceLine) {
		// this function validates metadata, both for the chartRec and the setRec
		// chartRec must contain KEYI, may contain TRP, BPM, and MTR
		// setRec must have PTN and TYP, may contain TRP (TRP from the chartRec is used if it's not present)
		let metaLine = sourceLine.replace("[", "");
		metaLine = metaLine.replace("]", "");
		let elements = metaLine.split(",")
		let keyWord = "";
		let value = "";
		let setMeta = {};
		elements.forEach((elem) => {		// for each element that is coded on the line
			let elems = elem.split(" ");
			if (elems.length == 2) {
				keyWord = elems[0];
				value = elems[1];
			} else {
				keyWord = elems[1];
				value = elems[2];
			}
			// console.log(`${keyWord}: ${value}`);
			if (this.validKeyWord(keyWord, value)) {	
				if (ChartMaker.metaKeywords[keyWord] == false) {	// this goes on setMeta TYP and PTN and TRP
					setMeta[keyWord] = value;
				} 
			}	
		});	
		// ALL OF THIS IS BEFORE ANY SETS ARE CREATED --> validate meta for ChartMaker class
		if (this.currentSetIndex < 0) { // first set only, set TRP for meta
			if (!this.keyWordIncluded(this.chartRec["meta"], "KEYI")) {
				this.addMessage(`must have KEYI on first metaLine`);
				this.errorFlag = true;
			} else if (!this.keyWordIncluded(this.chartRec["meta"], "KEYO")) {
				this.addMessage(`setting KEYO to KEYI of ${this.chartRec["meta"]["KEYI"]}`);
				this.chartRec["meta"]["KEYO"] = this.chartRec["meta"]["KEYI"] ;
			}
			if (this.chartRec["meta"]["KEYI"] == this.chartRec["meta"]["KEYO"]) {
				// TRP on meta will be 0, TRP will be 0 + anything on the set
				this.chartRec["meta"]["diff"] = 0;
			} else {
				this.chartRec["meta"]["diff"] = this.transpositionFactor(this.chartRec["meta"]["KEYI"], this.chartRec["meta"]["KEYO"]);
			}
			// console.log(this.chartRec["meta"]);			// you should have a complete meta rec
		}
		// 
		if (!("TRP" in setMeta)) {		// TRP not coded on the line
			setMeta["TRP"] = this.chartRec["meta"]["diff"];
		} else {
			setMeta["TRP"] = parseInt(setMeta["TRP"]) + this.chartRec["meta"]["diff"];
		}
		if (!("PTN" in setMeta)) {
			setMeta["PTN"] = this.chartRec["meta"]["PTN"];
			this.addMessage(`Set ${this.currentSetIndex} missing PTN, defaulting to ${setMeta["PTN"]}`);
		}
		this.currentLineIndex = -1; // line number within this set -- one line for every M line of source
		// console.log(setMeta);			// you should have a complete meta rec
		return setMeta;
	}	
	interpretCode() {
		this.currentSetIndex = -1;
		this.errorFlag = false;
		let eof = false;
		while (eof == false && this.errorFlag == false && this.sourceLineIndex < this.sourceLines.length) {
			// each set will have a meta line, and an array of chartLines 
			// each cell of the line will have an M(usic), as well as any of T(ext), voices 123, or B(ass) 
			// display order will be M123BT - text will always be on the bottom
			//****
			// first line must be meta line to establish required parameters -- chartRec.meta as well as set.meta for the first set
			let sourceLine = this.sourceLines[this.sourceLineIndex].trimEnd();
			// this will identify a meta line
			if (sourceLine.substring(0, 1) == "[") {	// new set, close out old one
				let setMeta = this.processMetaLine(sourceLine);
				if (this.chartRec["sets"].length > 0) {		// if there is an existing set in progress, close it out 
					this.chartRec["sets"][this.currentSetIndex]["meta"]["end"] = this.sourceLineIndex - 1;
				}
				this.currentSetIndex += 1;
				this.chartRec["sets"].push({"meta": setMeta, "lines":[]});
				setMeta["displayKey"] = this.getDisplayKey();
				this.sourceLineIndex += 1;
			} else if (sourceLine.substring(1, 2) == "]") { // [] inserts a hard rule into current set: "M": "X"				
				this.chartRec["sets"][this.currentSetIndex]["lines"].push([{"M": "X"}]);
				this.sourceLineIndex += 1;
			} else if (this.sourceLineIndex == 0) { 
					this.addMessage("first line must be metadata - aborting");
					this.errorFlag = true;
			} else if (sourceLine.length == 0) { // blank line
				this.addMessage("end of input");
				eof = true;
			} else { // this must be a music line
				// first, split the chord line into cells
				let charIndex = 0;
				let chordInProgress = '';
				let currentCellIndex = 0;
				this.currentLineIndex += 1; 
				// this will be a new line added to this.chartRec["sets"][this.currentSetIndex]["lines"], and array of cells
				this.chartRec["sets"][this.currentSetIndex]["lines"].push([]); // the line is an array of objects
				while (charIndex < sourceLine.length) {
				// for every character in the line	
					let chordChar = sourceLine.slice(charIndex, charIndex + 1);
					if (chordChar > ' ') {		// this is a chord character
						if (chordInProgress > '') {	// there's something already started
							chordInProgress += chordChar; // already a chord in progress, add to it
						} else {
							// start a new chordInProgress
							this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex].push({"start": charIndex});
							// console.log(this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex]);
							chordInProgress = chordChar;
							currentCellIndex = this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex].length - 1;
						}
					} else if (chordInProgress > '') {	// this chord is over, close it out and start a new one
						this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex][currentCellIndex]["M"] = chordInProgress;
						currentCellIndex += 1;
						chordInProgress = '';
					} 
					charIndex += 1;
				}
				if (chordInProgress > '') {
					this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex][currentCellIndex]["M"] = chordInProgress;
				}
				if (this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex][0]["start"] > 0) { // there's a pick-up, put a blank cell in at the start
					this.chartRec["sets"][this.currentSetIndex]["lines"][this.chartRec["sets"][this.currentSetIndex]["lines"].length - 1].unshift({"start": 0, "M": 0});
				} 
				// 	// now add the rest of the cells in the pattern -- process a PTN-sized bite of source lines
				let subIndex = this.sourceLineIndex;	// subIndex reflects this sourceLine you're processing, for MT it would be the T line
				if (this.chartRec["sets"][this.currentSetIndex]["meta"]["PTN"].length > 1) {
					let PTN = this.chartRec["sets"][this.currentSetIndex]["meta"]["PTN"].substring(1);
					for (const char of PTN) {  // this lets you order your output
						// add a T cell for each M
						subIndex += 1;
						sourceLine = this.sourceLines[subIndex];
						this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex].forEach ((cell, index) => {
							let start = cell["start"];
							let end = sourceLine.length;
							if (index < this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex].length - 1) {
								end = this.chartRec["sets"][this.currentSetIndex]["lines"][this.currentLineIndex][index + 1]["start"];
							}
							cell[char] = sourceLine.slice(start, end);
						});
					}
				}
				this.sourceLineIndex += this.chartRec["sets"][this.currentSetIndex]["meta"]["PTN"].length;
				// if (!(keyWordIncluded(lineCells[lineCells.length - 1], "M"))) {   // i don't know what this does
				// 	lineCells.pop();
				// }
			}
		}		
		// console.log(this.chartRec["sets"]);
	}
	validKeyWord(keyWord, value) {		//validate and set meta stuff, validate set data only 
		if (!this.keyWordIncluded(ChartMaker.metaKeywords, keyWord)) { // validate keyWord
			this.addMessage(`keyword ${keyWord} ignored`);
			return false;
		} else {
			// if (this.keyWordIncluded(this.chartRec["meta"], keyWord)) {	// if the keyWord is already there
			// 	this.addMessage(`${keyWord} currently contains ${this.chartRec["meta"][keyWord]}, replacing with ${value}`);
			// }
			// now you have a keyword, it matters what its value is: true for chart data, false for set
			this.chartRec["meta"][keyWord] = value;		// all get stored on meta
			if (ChartMaker.metaKeywords[keyWord] == false) {	// this goes on setMeta TYP and PTN and TRP
				// validate set Meta
				if (keyWord == "TYP") {
					if (!this.keyWordIncluded(ChartMaker.setTypes, value)) {
						this.addMessage(`TYP of ${value} is invalid`);
						return false;
					} 
				}
				if (keyWord == "PTN") {
					if (value[0] != "M") {
						this.addMessage(`PTN of ${value} is invalid`);
						return false;
					} 
				}	
				if (keyWord == "TRP") {
					if (!(value > -1 && (value < 13))) {	// if there's one here, add it to chartMeta value
						this.addMessage(`TRP of ${value} is invalid`);
						return false;
					}
				}	
			} else {		
				if (keyWord == "BPM") {
					if (isNaN(this.chartRec["meta"]["BPM"])) {
						this.addMessage(`BPM of ${value} is invalid`);
						return false;
					}			
				}	
				if (this.keyWordIncluded(["KEYI", "KEYO"], keyWord)) {	//KEYI abd KEYO must be valid notes
					if (!this.keyWordIncluded(ChartMaker.musicalNotes, value)) {
						this.addMessage(`${value} is not a valid key for ${keyWord}, aborting`);
						return false;
					}
				}
			}
		}
		return true;	
	}
	addMessage(message) {
		message = `Line: ${this.sourceLineIndex}: ${message}`
		// console.log(message);
		this.chartRec.messages.push(message);
	}
	transpositionFactor(noteIn, noteOut) { // will always be added, so it's % 12
		let pitchIn = ChartMaker.musicalNotes[noteIn];
		let pitchOut = ChartMaker.musicalNotes[noteOut];
		return (pitchOut + 12 - pitchIn) % 12;
	}
	transposeDisplayChord(chordIn, displacement) {
		if (chordIn == "0") { chordIn = "";}
		if (chordIn == "") {
			return "";
		}
		let chordOut = chordIn.toString().replaceAll('aug', '+');
		chordOut = chordOut.replaceAll('dim', '°');
		chordOut = chordOut.replaceAll('hd', '"ø"');
		// now transpose, if displacement > 0
		if (displacement == 0) {
			return chordOut;
		} else {
			return this.getDisplayNote(chordOut, displacement);
		}
	}
	getDisplayNote(currentName, displacement) {
		// console.log(`${currentName}, ${displacement}`);
		if (currentName > "") {
			let noteIn = "";
			let nameIn = "";
			if ((currentName.substring(1, 2) == "b") || (currentName.substring(1, 2) == "#")) {
				noteIn = currentName.substring(0, 2);
				nameIn = currentName.substring(2);
			} else {
				noteIn = currentName.substring(0, 1);
				nameIn = currentName.substring(1);
			}
			let pitch = ChartMaker.musicalNotes[noteIn];
			let newPitch = (pitch + displacement) % 12;
			let results = ChartMaker.musicalPitches[newPitch];
			return  results[0] + nameIn;
		}
	}
	getDisplayKey() {
		return this.getDisplayNote(this.chartRec["meta"]["KEYI"], this.chartRec["meta"]["diff"] + this.chartRec["sets"][this.currentSetIndex]["meta"]["TRP"]);
	}
}

