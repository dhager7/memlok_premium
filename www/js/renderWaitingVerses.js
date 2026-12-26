
function showNoWaitingVerses() {
	$('#waitingVersesList').empty();
	$('.jsShowWaiting').show();
}

function renderWaitingVerses (verseList, doPrint) {
	var source = $("#waiting-verses-template").html();
	var template;
	var scrollPos = $('#waitingListScroll').scrollTop();
	var data = {
		verses: []
	};

	if (doPrint){
		if (app.os === 'ios') {
			source = $("#waiting-verses-template-min").html();
		} else {
			source = $("#waiting-verses-template-min-android").html();
		}
	}
	template = Handlebars.compile(source);


	function addVerses() {
		_.forEach(verseList, function (verse) {
			verse.id = verse.id || verse.ID;
			verse.id = parseInt(verse.id);
			verse.width = app.verseWidth;
            verse.assistId = verse.id.toString() + 'w';
			verse.height = app.verseHeight;
			verse.btnSize = app.btnTextSize.toString();
            verse.unassigned = (verse.users && verse.userId !== app.userPreferences.userId) ;
            verse.dictKey = createDictKey(verse.id, verse.picture_id);

            verse.hint = getPictureAssist(verse.id, verse.picture_id);
            var cloneVerse = _.clone(verse);
			cloneVerse.isNotInReview = positionInList(allMyReviewVerses(), verse.id) < 0;

			if (cloneVerse.isNotInReview === true) {
				data.verses.push(cloneVerse);
			} else {
				_.remove(app.userPreferences.waitingVerses, function (id) {
					return verse.id === parseInt(id);
				});
			}
		});
	}


	Handlebars.registerHelper('myActionWaiting', function () {
		return 'addCardToMemoryListFromWaiting(' + this.id + ');';
	});

	Handlebars.registerHelper('myActionDeleteWaiting', function () {
		return 'deleteWaitDialog(' + this.id + ');';
	});


	addVerses();

	Handlebars.registerHelper('imageHeight', function () {
		return 3 * parseFloat(app.userSession.fontSize);

	});

	Handlebars.registerHelper('version', function () {
		return mlConstants.verseVersions[this.bible_id];
	});

	Handlebars.registerHelper('verseNotInReview', function () {
		return positionInList(allMyReviewVerses(), this.id) < 0;
	});
	if (data.verses.length > 0) {
		app.displayList = '#waitingVersesList';
		app.verseList = verseList;

		$('#waitingVersesList').empty().html(template(data));
		localizeHTMLReplace(addVersesProperties);
	} else {
		showNoWaitingVerses();
	}
	updateAppCSS();
	if (app.iOSLandscape === true) {
		setAppHeight($('#waitingVersesList'));
	}
	$('#waitingListScroll').scrollTop(scrollPos);
	hideFeaturesForAndroid();
}

function addCardToMemoryListFromWaiting(id) {
	var verseReference = generateReferenceById(id);
	BootstrapDialog.confirm({
		title: 'ADD A CARD',
		closable: false,
		message: 'Add ' + verseReference + ' to Review? ',
		btnCancelLabel: 'CANCEL', // <-- Default value is 'Cancel',
		btnOKLabel: 'ADD', // <-- Default value is 'OK',
		btnOKClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,
		btnCancelClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,

		callback: function (result) {
			if (result) {
				addingCardFromWaiting(id);
			} else {
			}
		},
		draggable: true
	});

}


function addingCardFromWaiting (id)  {
	var verseIdSelector, setWaitingIdSelector;

	var bible_id = getVerseById(id).bible_id;
	verseIdSelector = "#select" + id.toString();
	setWaitingIdSelector = "#setWaiting" + bible_id + id.toString();

	selectVerseBucket(verseIdSelector, setWaitingIdSelector, id, function () {
//		addingCardToMemoryList( id);
		$("#waiting"+ id).remove();
		_.remove(app.userPreferences.waitingVerses, function (verseId) {
			return id === parseInt(verseId);
		});
		if (app.userPreferences.waitingVerses.length === 0){
			showNoWaitingVerses();
		}
        memlokServer.syncToServer(app.userPreferences, syncFromServerWaitingCB);
		app.showSeldom = false;
	});

}

function deleteWaitDialog (id) {
	var verse = getVerseById(id);
	Handlebars.registerHelper('closeDeleteFromWait', function () {
		return "$('#deleteVerseFromWaitlistPopup').popup('close');$('#deleteVerseFromWaitlistPopup').remove();";
	});

	BootstrapDialog.confirm({
		title: 'REMOVE A CARD',
		closable: false,
		message: addWaitProperties.HTMLDeleteFromWait + '\n' +  generateReferenceById( id ) + bibleVersionParen(verse.bible_id),
		btnOKClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,
		btnCancelClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,

		callback: function (result) {
			if (result) {
				removeFromImagesList(id);
				deleteFromWaitList(id);
			} else {
			}
		},
		draggable: true
	});

}

function deleteFromWaitList (id) {
	var selectorId;
	selectorId = '#waiting' + id;
	app.userPreferences.waitingVerses  = _.reject(app.userPreferences.waitingVerses, function (verseId) {
		return parseInt(verseId) === id;
	});
	if (!app.userPreferences.waitingVerses) {
		app.userPreferences.waitingVerses = [];
	}
	$(selectorId).remove();
	if (app.userPreferences.waitingVerses.length === 0) {
		showNoWaitingVerses();
	}
	writeUserProfile();
	app.userPreferences.waitingDeleted = id;
	memlokServer.syncToServer(app.userPreferences, syncFromServerWaitingCB);
	app.userPreferences.waitingDeleted = null;

}