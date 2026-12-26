/**
 * Created by delmarhager on 2/23/15.
 */
var userImagesStartingIndex = 1000000;
var beginUserVerseId = 999999;

function retrieveUserImages() {
    getUserImages()  ;
    renderEditUserVerses();
    mlLoading('hide');
    showCustomCards();
    app.loadUserImages = false;
}
async function setupEditPage() {
    mlLoading('show');
    if (app.loadUserImages == true) {
        memlokServer.getImages(retrieveUserImages);
    } else {
        mlLoading('hide');
        showCustomCards();
    }
}

function showCustomCards() {
    mlShowPage('editUserNewVerse');
    $('#customCardsScroll').scrollTop(0); // the list keeps its place only for the Back button
}

function setupGiftCardPage() {
	renderGiftCards();
}

function deleteUserVerse(id) {
	memlokServer.deleteVerse(id, 'editUserNewVerse');
	memlokServer.verseAction(memlokDB.getVerseById(parseInt(id)), 'delete');
}

function deleteFromEdit(id) {
	var verse = getVerseById(id);
	var reference = generateReference(verse) + ' ' + bibleVersionParen(verse.bible_id);
	BootstrapDialog.confirm({
		title: 'REMOVE A CARD',
		closable: false,
		message: deleteFromEditProps.HTMLDeleteFromEdit + '\n' + reference,
		btnOKClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,
		btnCancelClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,

		callback: function (result) {
			if (result) {
				deleteUserVerse(id);
			} else {
			}
		},
		draggable: true
	});
}

function createEditCards() {
	memLokErrAlert('This feature will be returning very soon.', 'CUSTOM CARDS');
}

function setupVerseToDelete(id) {
	deleteFromEdit(id);
}

function generateReference(verse) {
	var reference = '',
		referenceEnd = 0,
		separator = '-';

	if (verse){

		if (verse.split && (verse.split === true || verse.split === 'true')) {
			separator = ',';
		}

		if (!verse.verseEnd) {
			referenceEnd = parseInt(verse.verse) + (parseInt(verse.bible_ref_id_end) - parseInt(verse.bible_ref_id_start));

		} else {
			if (verse.verseEnd && !isNaN(verse.verseEnd)) {
				referenceEnd = verse.verseEnd;
			}
		}

		reference = verse.book + ' ' + verse.chapter + ':' + verse.verse;
		if (verse.verse !== referenceEnd &&  !isNaN(referenceEnd) && referenceEnd !== 0) {
			reference += separator + referenceEnd.toString();
		}
//		reference = "<span style='color: green;'>" + reference + "</span>";

	}

	return reference;
}


function saveToMainListCopyEditCB(returnObject) {
	addNewVerseToUserCards(returnObject);
	returnObject.bible_id = parseInt(returnObject.bible_id);
	renderEditUserVerses();
}

function copyForMeEdit(verse) {
	memlokServer.addVerse(verse, saveToMainListCopyEditCB);
	memlokServer.verseAction(verse, 'add');
}

function copyFromSelectedVerseEdit(id) {
	var verse = _.clone(getVerseById(id));
	copyForMeEdit(verse);

}

function setCardDisplayState(data) {
	_.forEach(data.verses, function (verse) {
		verse.isNotInReview = notInBucket(allMyReviewVerses(), verse.id);
		let pictureAssist = verse.hint || getPictureAssist(verse.id, verse.picture_id)  || "";
		if (pictureAssist.length > 0 ) {
			verse.showPictureAssist = true;
		}
		if (verse.man_says && verse.man_says.length > 0) {
			verse.showManSays = true;
		} else {
			verse.manSays = false;
		}
		verse.isNotInWaiting = true;
		if (verse.isNotInReview && app.userPreferences.waitingVerses) {
			verse.isNotInWaiting = positionInList(app.userPreferences.waitingVerses, verse.id) < 0;
		}
	});
}

function sortVerseList(verseList) {
	_.forEach(verseList, function (verse) {
		var verseBook = _.trim(verse.book);
		var chapter;
		var verseBegin;
		verseBook = _.findIndex(bibleBooks.en, function (book) { // an array of books of the bible in biblical order
			return book === verseBook;
		}).toString();
		if (verseBook.length < 2) {
			verseBook = '0' + verseBook;
		}
		chapter = verse.chapter.toString();
		while (chapter.length < 3) {
			chapter = '0' + chapter;
		}
		verseBegin = verse.verse.toString();
		while (verseBegin.length < 3) {
			verseBegin = '0' + verseBegin;
		}
		verse.sortValue = verseBook + chapter + verseBegin;
	});
	return _.sortBy(verseList, function (verse) {
		return verse.sortValue;
	});
}

function filterByBook (book) {
	renderEditUserVerses(book);
	$('#customCardsScroll').scrollTop(0);
}

function sortCustomCards(newestFirst) {
	app.customCardSort = newestFirst;
	filterByBook($('#customCardBook').val());
}

async function renderEditUserVerses(book) {

	if (!book) {
		book = '';
	}
	if (book === 'All') {
		book = '';
	}
	var source = $("#edit-user-verses-template").html(),
		template = Handlebars.compile(source),
		scrollPos = $('#customCardsScroll').scrollTop(),
		newTestament = mlConstants.booksOfBible.indexOf('Matthew'),
		content = '<p class="ml-search-message userFontSize">' +
			(book === '' ? property.noNewVerses : property.noNewVersesInBook.replace('{book}', book)) + '</p>';
	var data = {
		verses: []
	};

	function versesForEdit() {
        setupUpSearchArray();
		if (book === '') {
			data.verses = _.sortBy(_.filter(allVerses, function (verse) {
				return (parseInt(verse.id) >= mlConstants.userVersesStartingIndex && verse.userId === app.userPreferences.userId);
			}), 'bible_ref_id_start');
		} else {
			data.verses = _.sortBy(_.filter(allVerses, function (verse) {
				return (parseInt(verse.id) >= mlConstants.userVersesStartingIndex && verse.userId === app.userPreferences.userId && verse.book === book);
			}), 'bible_ref_id_start');

		}
	}


	versesForEdit();
	var verseList = data.verses;
	var verseList = mlUniqBy(verseList, '_id');
	if (app.customCardSort === false) {
		verseList = sortVerseList(verseList);
	} else {
		verseList = _.sortBy(verseList, '_id');
		verseList.reverse();
	}

	_.forEach(verseList, function (verse) {
        if (!verse.assistId) {verse.assistId = verse.id.toString();}
		verse.width = app.verseWidth;
		verse.height = app.verseHeight;
		verse.btnSize = app.btnTextSize.toString();
	});
	data.verses = verseList;
	data.allBooks = property.allBooks;
	data.testaments = [
		{name: property.oldTestament, books: mlConstants.booksOfBible.slice(0, newTestament)},
		{name: property.newTestament, books: mlConstants.booksOfBible.slice(newTestament)}
	];
	setCardDisplayState(data);


	Handlebars.registerHelper('copyVerseForMeEdit', function () {
		return 'copyFromSelectedVerseEdit  (' + this.ID + ');';
	});

	Handlebars.registerHelper('addToWaitListEdit', function () {
		return 'addToWaitList  (' + this.ID + ');';
	});

	Handlebars.registerHelper('sendVerseToUser', function () {
		return 'sendFromSelectedVerse  (' + this.ID + ');';
	});

	app.displayList = 'template-edit-user-verses';
	app.verseList = verseList;
	$('#template-edit-user-verses').empty();
	if (data.verses.length > 0) {
		$('#template-edit-user-verses').html(template(data));
	} else {
		$('#template-edit-user-verses').html(content);
	}

	source = $("#bible-book-filter-template").html();
	template = Handlebars.compile(source);

	$('#customCardBook').html(template(data)).val(book || 'All');
	$('#customCardBookText').text(book || property.allBooks);
	chooseSegment(app.customCardSort === false ? '#customSortBook' : '#customSortNewest');

	localizeHTMLReplace(newVerseProperties);

	$('.jsEditThisVerse').unbind().bind('click', function (e) {
		setEditCardHeader();
		app.secondVerseImage = false;
		app.firstVerseImage = true;
		app.tryFromMain = false;
		app.tryFromEditCustom = true;
        app.startPointCardCreate = _.last(app.browserHistory)
		setupVerseToEdit(e.currentTarget.id);
	});


	$('.deleteThisVerse').unbind().bind('click', function (e) {
		setupVerseToDelete(parseInt(e.currentTarget.id));
	});

	$('.HTMLElEditUserVerses').show();
	$('.HTMLElShowGiftCardVerses').hide();

	updateAppCSS();
	if (app.iOSLandscape === true) {
		setAppHeight($('#template-edit-user-verses'));
	}
	$('#customCardsScroll').scrollTop(scrollPos);
	hideFeaturesForAndroid();
}

function renderGiftCards() {
	var source = $("#edit-user-verses-template").html(),
		template = Handlebars.compile(source),
		data = {
			verses: []
		};

	function versesForEdit() {
		data.verses = _.sortBy(_.filter(allVerses, function (verse) {
			return parseInt(verse.ID) > mlConstants.userVersesStartingIndex && verse.userId != app.userPreferences.userId;
		}), 'bible_ref_id_start');
	}

	versesForEdit();

	if (data.verses) {
		data.verses.forEach(function (verse) {
			verse.isGift = true;
			verse.height = app.verseHeight;
			verse.width = app.verseWidth;
			verse.btnSize = app.btnTextSize.toString();
		});
	}

	setCardDisplayState(data);

	Handlebars.registerHelper('addToWaitListEdit', function () {
		return 'addToWaitList  (' + this.ID + ');';
	});

	$('#template-edit-user-verses').empty();
	if (data.verses.length > 0) {
		$('#template-edit-user-verses').html(template(data));
	} else {
		$('#template-edit-user-verses').html('<p class="ml-search-message userFontSize">' + property.noGiftCards + '</p>');
	}

	localizeHTMLReplace(newVerseProperties);

	$('.HTMLElEditUserVerses').hide();
	$('.HTMLElShowGiftCardVerses').show();


	updateAppCSS();
	if (app.iOSLandscape === true) {
		setAppHeight($('#template-edit-user-verses'));
	}

}


function updatedVerseToLocalStorage(verse) {
	var storedUserVerses = JSON.parse(window.localStorage.getItem('userVerses'));

	if (!storedUserVerses) {
		storedUserVerses = [];
	} else {
		storedUserVerses = _.reject(storedUserVerses, function (aVerse) {
			return aVerse.id === verse.id;
		});
	}
	storedUserVerses.push(verse);
	window.localStorage.setItem('userVerses', JSON.stringify(storedUserVerses));
}

// listTopic is the topic whose card list the edit was started from, if any.
function setupVerseToEdit(verseId, listTopic) {
	app.uiReferenceModified = false;
	var verse = getVerseById(verseId);
	if (parseInt(verse.id) < 100000) {
		verse.coreId = verse.id;
		// A stock card can be in several topics but carries only one of them, so keep the one
		// it was opened from. A card the user has already changed keeps the topic saved with it.
		if (listTopic && !verse.userModified) {
			verse.topic = listTopic;
		}
	}
	clearSelectedImage();
	setupVerseEditForm(verse);
}

function setupVerseEditForm(verse) {
	resetVerseEditForm();
	var split = '-';
	mlShowPage('addNewVerseReference');
	app.editVerse = _.clone(verse);
	setupReferencePage();
	setReferenceValues(verse);
    $('#hintInput').val(verse.hint || picture_explain[getPictureHint(verse.id, verse.picture_id)] || "");

    $('#versionText').val(mlConstants.versions[verse.bible_id]);
	$("#verseInput").val(verse.scripture);
	//$("#manSaysInput").val(verse.man_says);
	$('#topicText').val(verse.topic);
	app.suggestedTopic = null;
	app.selectedImage = verse.picture_id;

	$('.jsElCreateCardHeader').hide();
	$('.jsElEditCardHeader').show();
	$('#newEditTextBtn').removeAttr('disabled');
	$('#newImageBtn').removeAttr('disabled');
	if (app.verseEdit === false) {
		$('.jsElSaveButtons').hide();
	}
	enableReferenceButtons();
	iosDeviceFixes();
}

function setupVerseToRevert(verseId) {
	revertVerse(verseId);
	memlokServer.verseAction(getVerseById(verseId), 'revert');
}

function revertCoreVerse(id) {
	memlokServer.deleteUserVerse(getVerseById(id));
}

function revertVerse(id) {
    setupUpSearchArray();
	var verse = getVerseById(parseInt(id));
	// var verse = _.find (allVerses,  function(verse) {
    //     return (parseInt(id) === parseInt(verse.id) && verse.userModified) ; }
    // );
	BootstrapDialog.confirm({
		title: HTMLProperties.HTMLConfirmAlert,
		message: revertVerseProps.HTMLRevertVerse + generateReference(verse) + bibleVersionParen(verse.bible_id),
		callback: function (result) {
			if (result) {
				revertCoreVerse(id);
			} else {
			}
		},
		draggable: true
	});

}

function imageIndex(id) {
	if (id < userImagesStartingIndex) {
		return id;
	} else {
		return _.findIndex(app.imageList, function (imageId) {
			return imageId === id;
		});
	}
}