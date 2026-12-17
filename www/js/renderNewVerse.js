/**
 * Created by delmarhager on 2/23/15.
 */

function setupNewVerseReviewPage() {
	renderVerse();
}

function renderPreviewVerse() {

	var data = {};



	var source = $("#card-image-preview-template").html();
	var template = Handlebars.compile(source);

	data.title = "PREVIEW";
	data.back = 'back';
	data.template = '#nav-header-version-1-template';
	data.location = '#addNewVersePreviewHeader';
	renderNavHeader(data);
	iosDeviceFixes();
	data = {
		verses: []
	};
	var verse;

	getVerseFromForm(data.verses);
	verse = data.verses[0];
	if (data.verses[0].picture_id === 0) {
		data.verses[0].picture_id = 1000;
	}
	$('#cardImage').empty();
	$('#cardImagePreview').empty().html(template(verse));
	$('#stopSpeaking').hide();

	setFontSizeInHTML();

	if (verse) {
		source = $("#preview-card-text-template").html();
		template = Handlebars.compile(source);
		var verseId = parseInt(verse.ID || verse.id).toString();
		mlConsoleLog('render card text');
		app.verseTextScroll = 0;
		data = verse;

		$('#cardText').empty();
		$('#cardTextPreview').empty().html(template(data));

		setFontSizeInHTML();
		displayHelps();
		localizeHTMLReplace(cardProperties);
		updateAppCSS();
		setupSpacer($('#imageReviewPage'), $('#imageHeader'));

		mlConsoleLog('render card text leave');
		$('.jsFlipText').unbind().bind('click', flipInPlaceText);

		$('.text-preview-frame').css('height', app.verseFrameHeight.toString() + 'px');
		$('.scrollable-memlok-review').css('height', app.verseFrameHeight.toString() + 'px');
		app.flipStatus = false;
		flipPreviewCardInPlace();
	}
	$('.card-background').css('height', app.cardBackHeight.toString() + 'px');
	$('.verseImageLayout').css('width', app.reviewImageWidth.toString() + 'px');
	$('.verseImageLayout').css('height', app.reviewImageHeight.toString() + 'px');
	$('#verseAssist').hide();
	hideFeaturesForAndroid();
	iosDeviceFixes();
}

function renderVerse() {
	var source = $("#verse-template").html();
	var template = Handlebars.compile(source);
	var data = {
		verses: []
	};
	getVerseFromForm(data.verses);

	$('#newVerse').empty().html(template(data));

	updateAppCSS();
//	localizeHTML(newVerseProperties);

	$('.jsSaveVerseWaiting').unbind().bind('click', function () {
		memlokServer.addVerse(app.editVerse, saveToWaitingCB);
		memlokServer.verseAction(app.editVerse, 'add');
	});

	$('.jsSaveVerseReviewAdd').unbind().bind('click', function () {
		memlokServer.addVerse(app.editVerse, saveToReviewAddCB);
		memlokServer.verseAction(app.editVerse, 'add');
	});

}

function getVerseFromForm(verses) {
	var newVerse = {};
	newVerse._id = app.editVerse._id;

//	getVerseFromEntry(app.editVerse);

//	setReferences(app.editVerse);


	verses.push(_.cloneDeep(app.editVerse));

}
function getReferenceFields(newVerse) {
	var separator = '-';
	newVerse.split = false;
//	if (separator == ',') { //todo: We are not doing the split in version 6 at this time
//		newVerse.split = true;
//	}
	newVerse.separator = '';
	newVerse.version = $('#title_bible_text').html();
	newVerse.bible_id = mlConstants.bgversions.indexOf(newVerse.version);
	newVerse.book = $('#title_book_text').html();
	newVerse.chapter = parseInt($('#title_chapter_text').html());
	newVerse.verse = parseInt($('#title_verse_start_text').html());
	newVerse.verseEnd = parseInt($('#title_verse_end_text').html()) || '';
	if (newVerse.verse === newVerse.verseEnd) { // this is done in version 6 because we removed the separator
		newVerse.separator = '-';
	}
	if (newVerse.verseEnd === '') {
		newVerse.separator = '-';
		newVerse.verseEnd = newVerse.verse;
	}
	newVerse.bible_id = mlConstants.bgversions.indexOf(newVerse.version);
	app.editVerse = app.editVerse || {};
	app.editVerse.bible_id = newVerse.bible_id;
	app.editVerse.separator = newVerse.separator;
	app.editVerse.book = newVerse.book;
	app.editVerse.chapter = parseInt(newVerse.chapter);
	app.editVerse.verse = parseInt(newVerse.verse);
	app.editVerse.verseEnd = parseInt(newVerse.verseEnd);
	app.editVerse.version = newVerse.version;


}

function getVerseFromEntry(newVerse) {
	getReferenceFields(newVerse);
	newVerse.scripture = $('#verseInput').val().trim();
//	newVerse.man_says = $('#manSaysInput').val().trim();
//	newVerse.topic = _.capitalize($('#topicText').val().trim());
//	newVerse.picture_id = app.selectedImage;
}

function addNewVerseToLocalStorage(verse) {
	var storedUserVerses = JSON.parse(window.localStorage.getItem('userVerses'));
	if (!storedUserVerses) {
		storedUserVerses = [];
	}
	storedUserVerses.push(verse);
	window.localStorage.setItem('userVerses', JSON.stringify(storedUserVerses));
}


function removeVerseFromLocalStorage(id) {
	id = parseInt(id);
	var storedUserVerses = JSON.parse(window.localStorage.getItem('userVerses'));
	if (!storedUserVerses) {
		storedUserVerses = [];
	} else {
		storedUserVerses = _.reject(storedUserVerses, function (aVerse) {
			aVerse.id = aVerse.id || aVerse.ID;
			aVerse.id = parseInt(aVerse.id);
			return aVerse.id === id;
		});
	}
	window.localStorage.setItem('userVerses', JSON.stringify(storedUserVerses));
}


function setReferences(verse) {
	function zfill(num, len) {
		return (Array(len).join("0") + num).slice(-len);
	}
	if (parseInt(verse.ID) > mlConstants.userVersesStartingIndex) {
		var bookNum = mlConstants.booksOfBible.indexOf(verse.book) + 1,
			bookChapter = zfill(verse.chapter.toString(), 4),
			bookVerseStart = zfill(verse.verse.toString(), 3),
			bookVerseEnd = bookVerseStart;
		if (verse.verseEnd && verse.verseEnd !== '') {
			bookVerseEnd = zfill(parseInt(verse.verseEnd.toString()), 3);
		}

		if (verse && verse.verseEnd === "") {
			bookVerseEnd = bookVerseStart;
		}
		verse.bible_ref_id_start = parseInt(bookNum.toString() + bookChapter + bookVerseStart);
		verse.bible_ref_id_end = parseInt(bookNum.toString() + bookChapter + bookVerseEnd);
	}
}


function setReferenceValue(book, chapter, verse) {
	function zfill(num, len) {
		return (new Array(len).join("0") + num).slice(-len);
	}

	var bookNum = book,
		bookChapter = zfill(chapter.toString(), 4),
		bookVerse = zfill(verse.toString(), 3);

	return parseInt(bookNum.toString() + bookChapter + bookVerse);

}

function resetVerseEditForm() {
	var versionId = app.userPreferences.version || 1;
	var version = mlConstants.bgversions[parseInt(versionId)];
	$('#title_bible_text').html(version);
	$('#title_book_text').html(HTMLProperties.HTMLBook);
	$('#title_chapter_text').html(HTMLProperties.HTMLChapter);
	$('#title_verse_start_text').html(HTMLProperties.HTMLFirstVerse);

	$('#title_verse_end_text').html(HTMLProperties.HTMLLastVerse);
//	$('#title_verse_separator').html(HTMLProperties.HTMLVerseSeparator);

	$("#verseInput").val('');
//	$("#manSaysInput").val('');
	// The last topic used stands in until one is suggested for the new verse
	app.suggestedTopic = app.userPreferences.lastTopic || "";
	$('#topicText').val(app.suggestedTopic);
	app.selectedImage = 0;
	$('#previewVerse').empty();
	resetImagePage();
	setupReferencePage();
}

function validateVerseReference() {
	var newVerse = {};

	getVerseFromEntry(newVerse);

	return true;
}

function setBookName(book) {
	book = book.toLowerCase();
	var bookNumber = _.findIndex(mlConstants.booksOfBible, function (bibleBook) {
		return bibleBook.toLowerCase().search(book) === 0;
	});

	if (bookNumber >= 0) {
		$('#bookText').val(mlConstants.booksOfBible[bookNumber]);
	}
}
function validateVerseEntry() {
	var newVerse = {};

	getVerseFromEntry(newVerse);

	if (newVerse.scripture.length > 0) {
		return true;
	} else {
		memLokErrAlert(property.allFieldsFilled);
		return false;
	}
}

function getBookNumber(book) {
	book = book.toLowerCase();
	var sub1, sub2;
//	var bookNumber = mlConstants.booksOfBible.indexOf(book);
	if (book[0] === '1' || book[0] === '2') {
		if (book[1] !== ' ') {
			sub1 = book.substr(0, 1);
			sub2 = book.substr(1);
			book = sub1 + ' ' + sub2;
		}
	}
	var bookNumber = _.findIndex(mlConstants.booksOfBible, function (bibleBook) {
		return bibleBook.toLowerCase().search(book) === 0;
	});
	return bookNumber + 1;
}

function createCustomCard() {
	setCreateCardHeader();
	resetVerseEditForm();
	isOnline(function () {
		if (!app.license || app.license === null ) {
			subscribeAlert(property.foreverFeature);
		} else if ( app.license.expired === true){
			subscribeExpiredAlert(property.subscriptionFeatureExpiredForever);
		} else {
			$('.jsElSaveVerseNew').show();
			$('.jsElSaveVerseEdit').hide();
			$('.jsElShowCoreEdit').hide();

			app.verseEdit = false;
//			resetImagePage();
			app.editVerse.picture_id = 0;
			app.editVerse.secondImage = 0;
			app.secondVerseImage = false;
			app.firstVerseImage = true;
            app.startPointCardCreate = _.last(app.browserHistory)
            $('#hintInput').val("");
			mlShowPage('addNewVerseReference');
			iosDeviceFixes();
		}
	});
}
function validateVerse(book, chapter, verse) {
	var bookNumber = getBookNumber(book) - 1;
	if (bookNumber >= 0 && mlConstants.bibleVersesPerChapter[bookNumber][chapter - 1] >= verse) {
		return true;
	} else {
		return false;
	}
}

