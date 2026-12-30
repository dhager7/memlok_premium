function shareFromSelectVerse(id) {
    app.shareVerse = _.clone(getVerseById(id));
    shareWithFriendsColor();

}

function copyFromSelectedVerse(id) {
    var verse = _.clone(getVerseById(id));
    copyForMe(verse);

}

function addImageToList(id) {
    app.userPreferences.images = app.userPreferences.images || [];
    app.userPreferences.images.push(id);
    app.userPreferences.images = _.uniq(app.userPreferences.images);
}

function addToImagesList(id) {
    app.userPreferences.images = app.userPreferences.images || [];
    if (app.userPreferences.useNewPics && (app.userPreferences.useNewPics === "true" || app.userPreferences.useNewPics === true)) {
        addImageToList(id);
//		memlokServer.syncToServer(app.userPreferences);
    }
}

function removeFromImagesList(id) {
    app.userPreferences.images = app.userPreferences.images || [];
    _.pull(app.userPreferences.images, id);
//	memlokServer.syncToServer(app.userPreferences);
}

function copyForMe(verse) {
    memlokServer.addVerse(verse, saveToMainListCopyCB);
    memlokServer.verseAction(verse, 'add');
}

function sendFromSelectedVerse(id) {
    sendToFriends(id);
    mlShowPage('sendMemlokVersePage');
}
function removeAssignedVerse(id) {
    BootstrapDialog.show({
        title: 'REMOVE ASSIGNED VERSE',
        message: 'Are you sure you want remove the assigned verse ' + generateReferenceById(id)+'? ',
        buttons: [{
            label: 'REMOVE',
            action: function (dialogItself) {
                let verse = _.clone(getVerseById(id));
                memlokServer.removeAssigned(id, function(returnObject) {
                    deleteFromWaitList(id);
                    app.userPreferences.assignedCards = [];
                    removeFromBucket(id, app.userPreferences.verseBucket);
                    removeFromImagesList(id);
                    deleteVerseFromMemory(id, true);
                    if (parseInt(id) > 1000000) {
                        _.remove(allVerses, function(n) {
                            return n.id == id.toString();
                        })
                       _.remove(userVerses, function(n) {
                            return n.id == id.toString();
                        })
                    }
                    readBibleBookList(verse.book, verse.bible_id)
                });
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        },
            {
                label: 'CANCEL',
                action: function (dialogItself) {
                    dialogItself.close();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false


    });
    removeFromBucket(id)
}
function selectVerseBucket(verseIdSelector, setWaitingIdSelector, id, cb) {
    var verseReference = generateReferenceById(id);
    BootstrapDialog.show({
  //      message: 'Choose a review group for ' + verseReference + '.',
        message: '<p style="color: var(--ml-error);font-weight: bold;">Changes in daily review verses will not show up in review until tomorrow.</p>' + 'Choose a review group for ' + verseReference,
        title: function () {
            var title = $('<div class="container"><div class="row"><div class="col-10">' + "Verse Review Group" + '</div>' +
                '<div class="aright moonfont userFontSize icon-cross ui-btn-dialog-medium-size-btn-message" onclick="BootstrapDialog.closeAll();" style=""></div></div></div>');
            return title;
        },

        closable: false,
        buttons: [
            {
                label: 'Daily',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    dialog.close();
                    confirmAddVerse(verseIdSelector, setWaitingIdSelector, id, 'daily');
                    if (cb) {
                        cb();
                    }
                }
            },
            {
                label: 'Frequent',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    confirmAddVerse(verseIdSelector, setWaitingIdSelector, id, 'frequent');
                    dialog.close();
                    if (cb) {
                        cb();
                    }
                }
            },
            {
                label: 'Occasional',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    confirmAddVerse(verseIdSelector, setWaitingIdSelector, id, 'occasional');
                    dialog.close();
                    if (cb) {
                        cb();
                    }
                }
            },
            {
                label: 'Seldom',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    confirmAddVerse(verseIdSelector, setWaitingIdSelector, id, 'seldom');
                    dialog.close();
                    if (cb) {
                        cb();
                    }
                }
            }]
    });
}

function confirmAddVerse(verseIdSelector, setWaitingIdSelector, id, verseBucket) {
    setReviewSelector = "#select1" + id.toString() + 'Review';
    app.userPreferences.verseReviewDays = [];
    $(verseIdSelector).remove();
    $(setWaitingIdSelector).remove();
    $(setReviewSelector).removeClass("d-none");
    addToImagesList(id);
    addingCardToMemoryList(id, verseBucket);
    app.userPreferences.syncToken = moment().format();
    app.showSeldom = false;
    iPadFix();
//	firstVerse();
//	mlShowPage('review');
}

function renderVerseAdd(idOfCard, reference, bible_id) {
    var verseIdSelector = "#select" + idOfCard.toString() +'add',
        setWaitingIdSelector = "#setWaiting" + bible_id + idOfCard.toString();

    var verse = getVerseById(idOfCard);

    if (positionInList(allMyReviewVerses(), idOfCard) < 0) {
        if (!app.license || app.license === null) {
            BootstrapDialog.show({
                title: 'ADD A CARD',
                closable: false,
                message: addVerseProperties.HTMLAddBasic + '\n' + generateReference(verse) + bibleVersionParen(bible_id),
                buttons: [
                    {
                        label: 'Review',
                        cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
                            dialogItself.close();
                            selectVerseBucket(verseIdSelector, setWaitingIdSelector, idOfCard);
                        }
                    },
                    {
                        label: 'Cancel',
                        cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
                            dialogItself.close();
                        }
                    }
                ],
                draggable: true
            });
        } else {
            BootstrapDialog.show({
                title: "ADD A CARD",
                closable: false,
                message: 'Add ' + generateReference(verse) + bibleVersionParen(bible_id) + ' to Review or Waiting List:' + '\n',
                buttons: [{
                    label: 'Review',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        selectVerseBucket(verseIdSelector, setWaitingIdSelector, idOfCard);
                    }
                }, {
                    label: 'Waiting List',
                    cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft',
                    // no title as it is optional
                    action: function (dialogItself) {
                        addToImagesList(idOfCard);
                        addToWaiting(idOfCard, bible_id);
                        prepareWaitingList();
                        dialogItself.close();
                    }

                }, {
                    label: 'Cancel',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                    }
                }],
                draggable: true
            });
        }

    }

}

function isRevertable(verse) {
    var state = false;
    if (verse.coreId) {
        state = true;
    }
    return state;
}


function addVerses(verseList, data) {
    var freeApp = true;
    var sliceValue = -4;
    freeApp = isFreeApp();
    _.forEach(verseList, function (verse) {
        if (!verse.ID) {
            verse.ID = verse.id;
        }
        verse.btnSize = app.btnTextSize.toString();
        verse.ID = parseInt(verse.ID);
        verse.id = parseInt(verse.ID);

        var cloneVerse = _.clone(verse);
        cloneVerse.assistId = createDictKey(cloneVerse.id, cloneVerse.picture_id);
        if (!cloneVerse.assistId) {cloneVerse.assistId = verse.id.toString();}
        cloneVerse.isNotInReview = notInBucket(allMyReviewVerses(), verse.id);
        cloneVerse.isNotInWaiting = true;
        cloneVerse.manSays = false;
        cloneVerse.isNotFree = !freeApp;
        if (app.license && (app.license.expired === 'true' || app.license.expired === true)) {
            delete cloneVerse.isNotFree;
        }
        cloneVerse.unassigned = (cloneVerse.users && cloneVerse.userId !== app.userPreferences.userId) ;
        cloneVerse.revert = isRevertable(cloneVerse);
        if (cloneVerse.revert === true) {
            cloneVerse.custom = true;
        }
        cloneVerse.allowWaiting = !freeApp;
        cloneVerse.allowToCopy = !app.free && !cloneVerse.sourceID;
        if (cloneVerse.isNotInReview && app.userPreferences.waitingVerses) {
            cloneVerse.isNotInWaiting = positionInList(app.userPreferences.waitingVerses, verse.id) < 0;
        }
        if (app.userPreferences.manSaysShow && (app.userPreferences.manSaysShow === "true" ||
            app.userPreferences.manSaysShow === true)) {
            cloneVerse.manSays = true;
        }
        data.verses.push(cloneVerse);

    });
}

function addToWaitingListSync(id) {
    if (!app.userPreferences.waitingVerses) {
        app.userPreferences.waitingVerses = [];
    }
    app.userPreferences.waitingVerses.push(id);
    app.userPreferences.syncToken = moment().format();
    memlokServer.syncToServer(app.userPreferences, function (retObj) {
        syncFromServerCB(retObj);
        BootstrapDialog.alert({
            title: 'SAVED TO WAITING LIST',
            message: generateReferenceById(id) + ' has been saved to your Waiting List. Access your Waiting List by tapping the (+) icon in Review or from the main menu by tapping Waiting List.',
            type: BootstrapDialog.TYPE_PRIMARY, // <-- Default value is BootstrapDialog.TYPE_PRIMARY
            closable: false, // <-- Default value is false
            draggable: true // <-- Default value is false
        });
    });

}

function addToWaiting(id, bible_id) {
    var queueIdSelector = "#setWaiting" + bible_id.toString() + id.toString();

    app.userPreferences.waitingVerses = app.userPreferences.waitingVerses || [];

    if (app.online === false) {
        app.userPreferences.waitingVerses.push(id);
        app.userPreferences.syncToken = moment().format();
        writeUserProfile();
    } else {
        addToWaitingListSync(id);
    }
    $(queueIdSelector).html(property.inQueue);
    // Verse lists: swap the Add button for the Waiting icon, as confirmAddVerse does for Reviewing.
    $('#select' + id.toString() + 'add').remove();
    $('#select1' + id.toString() + 'WaitingIcon').removeClass('d-none');
}

function addToWaitList(id) {
    var verse = getVerseById(id);
    BootstrapDialog.confirm({
        title: 'ADD A CARD',
        closeable: false,
        message: addWaitProperties.HTMLAddToWaitingListText,
        btnOKClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,
        btnCancelClass: 'ui-btn-dialog-small btn-outline-memlok aleft', // <-- If you didn't specify it, dialog type will be used,
        callback: function (result) {
            if (result) {
                addToWaiting(id, verse.bible_id);
            } else {
            }
        },
        draggable: true
    });

}

function getDaysInRow() {
    var days = 0;
    var reviewDate;
    var reviewDiff;
    var reviewDates = [];
    var posLength = app.userPreferences.allReviewDays.length;
    var pos = 0;
    // make sure the review dates have all the same string length
    while (pos < posLength) {
        reviewDate = parseInt(app.userPreferences.allReviewDays[pos]).toString().substring(0, 7);
        if (reviewDate.length === 5) {
            reviewDate = reviewDate.substring(0, 4) + '00' + reviewDate.substring(4);
        }
        if (reviewDate.length === 6) {
            reviewDate = reviewDate.substring(0, 4) + '0' + reviewDate.substring(4);
        }
        reviewDates[pos] = reviewDate;
        pos++;
    }

    reviewDates = _.uniq(reviewDates);
    pos = reviewDates.length - 1;
    while (pos >= 0) {
        reviewDiff = parseInt(reviewDates[pos]) - parseInt(reviewDates[pos - 1]);
        if (parseInt(reviewDates[pos]) === parseInt(reviewDates[pos - 1])) {
            pos--;
        } else if (reviewDiff == 1 || reviewDiff == 634 || reviewDiff == 635 || reviewDiff == 636) { //days of year from 1000
            pos--;
            days++;
        } else {
            days++;
            break;
        }
    }
    return days;
}

function getDaysThisYear() {
    var posLength;
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];

    if (app.userPreferences.allReviewDays.length === 0) {
        app.userPreferences.allReviewDays.push(getMemLokDate());
    }
    posLength = app.userPreferences.allReviewDays.length - 1;
    var year = app.userPreferences.allReviewDays[posLength].substring(0, 4);
    var reviewDates = [];
    var numberInYear = 1;
    var pos = 0;

    while (pos < posLength) {
        reviewDates[pos] = app.userPreferences.allReviewDays[pos].substring(0, 7);
        pos++;
    }

    reviewDates = _.uniq(reviewDates);
    pos = reviewDates.length - 1;
    while (pos >= 0) {
        if (reviewDates[pos].substring(0, 4) === year) {
            numberInYear++;
        }
        pos--;
    }
    return numberInYear;
}

function getPerfectWeeks() {
    var pos = app.userPreferences.allReviewDays.length - 1;
    var weeks = 0;
    var weekCount = 0;
    while (pos > 0) {
        if (parseInt(app.userPreferences.allReviewDays[pos]) - parseInt(app.userPreferences.allReviewDays[pos - 1]) == 1) {
            weekCount++;
            if (weekCount === 5) {
                weekCount = 0;
                weeks++;
            }
        } else {
            weekCount = 0;
        }

        pos--;
    }
    return weeks;
}

function renderReviewCongrats(percentile) {
    var source = $('#review-congrats-template').html();
    var template = Handlebars.compile(source);
    var percent = percentile || 0;
    memlokServer.reviewdays(app.userPreferences.userId, function (result) {
        var data = {};
        data.days = result.daysInTheYear;
        data.daysInRow = result.daysInARow;
        data.weeks = 0;
        data.dayLabel = 'days';
        if (parseInt(data.daysInRow) === 1) {
            data.dayLabel = 'day';
        }
        data.dayReviewLabel = 'days';
        if (data.days === 1) {
            data.dayReviewLabel = 'day';
        }
        data.weekReviewLabel = 'weeks';
        if (data.weeks === 1) {
            data.weekReviewLabel = 'week';
        }
        if (percent > 0) {
            data.percent = Math.round (percent);
        }
        data.weeks = getPerfectWeeks();
        $('#reviewCongrats').empty().html(template(data));
        setFontSizeInHTML();
        displayHelps();
        localizeHTMLReplace(HTMLProperties);
    });
}

function prepareVerseDisplay() {
    let pictureAssist = app.verse.hint || getPictureAssist(app.verse.id, app.verse.picture_id) || "";
    if (pictureAssist.length > 0) {
        app.verse.showPictureAssist = true;
    } else {
        app.verse.showPictureAssist = false;
    }

    setReviewFrequency(app.verse);
    setupVersePages(app.verse);
    app.flipStatus = false;
    displayVersePicture('slide');
}

function slideForward() {
//    console.log('slideForward ' + app.verse.id);
    var bucket = app.userPreferences.verseBucket;
    app.userPreferences.setPos = true;
    checkValidReviewPos();
    app.lastVerse = app.lastVerse || false;
    $("#new-review").show();
    $("#review-again").show();
    if (app.lastVerse === true && app.showSeldom === false) {
        renderReviewMsg();
        renderReviewCongrats();
        setReviewCardPos(0);
        if (app.online === false && !rotationIsOff()) {
            setReviewCardPos(1);
        }
        setupAppReview();
        mlShowPage('finishedReview');
        app.lastVerse = false;
 //       memlokServer.syncToServerExt(app.userPreferences, writeUserProfile);
        return;
    }

    if (app.lastVerse === true && app.showSeldom === true) {
        $("#new-review").hide();
        $("#review-again").hide();
        setReviewCardPos( 0);
        app.showSeldom = false;
        bucket.seldomRandom = bucket.seldomRandom || [];
        bucket.seldomRandom = _.uniq(bucket.seldomRandom.concat(app.seldomReview || []));
        app.seldomReview = [];
        app.userPreferences.verseBucket.seldomRandom = _.clone(bucket.seldomRandom);
        let percentile = (1.0 - bucket.seldomRandom.length / bucket.seldom.length) * 100;
        setupAppReview() ;
        renderReviewCongrats(percentile);
        app.userPreferences.setPos = false;
        mlShowPage('finishedReview');
        app.lastVerse = false;
//        memlokServer.syncToServerExt(app.userPreferences, writeUserProfile);
        return;
    }
    if (mldisplay.reviewVerseFlow.length === 2) {
        app.lastVerse = true;
    }

    if (mldisplay.reviewVerseFlow.length > 0) {
        app.verse = null;
        while (!app.verse) {
            if (mldisplay.reviewVerseFlowPos % 2 !== 0) {
                mldisplay.reviewVerseFlowPos--;
            }
//		app.lastVerse = false; //are we the last verse in our daily review
            mldisplay.reviewVerseFlowPos += 2;
            if (mldisplay.reviewVerseFlowPos >= mldisplay.reviewVerseFlow.length) {
                mldisplay.reviewVerseFlowPos = 0;
            }
            setReviewCardPos(mldisplay.reviewVerseFlowPos / 2);
            mlConsoleLog('slideForward pos = ' + mldisplay.reviewVerseFlowPos);
            app.verse = getVerseById(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos].id);
        }
        if (app.verse) {
            prepareVerseDisplay();
        }

//		memlokServer.verseAction(app.verse, 'reviewPicture');
        if (mldisplay.reviewVerseFlowPos + 2 >= mldisplay.reviewVerseFlow.length) {
            app.lastVerse = true; // we are at the last verse in the daily review
        }

    }
    if (app.os === 'android') {
        cordova.plugins.Keyboard.hide();
    }

}

function getReviewCardPos() {
    if (app.showSeldom === false) {
        return parseInt(window.localStorage.getItem('reviewPos') || 0);
    } else {
        let pos = parseInt(window.localStorage.getItem('seldomReviewPos') || 0);
        if (mldisplay.reviewVerseFlowVerses.length !== 0) {
            var verse = getVerseById(mldisplay.reviewVerseFlowVerses[pos]);
            while (!verse) {
                if (pos < mldisplay.reviewVerseFlowVerses.length - 1) {
                    pos++;
                } else {
                    pos = 0;
                }
                verse = getVerseById(mldisplay.reviewVerseFlowVerses[pos]);
            }
        } else {
            pos = 0;
            window.localStorage.setItem('seldomReviewPos', 0)
        }
        app.seldomReviewPos = pos;
        return pos;
    }
}

function setReviewCardPos(pos) {
    if (app.showSeldom === false) {
        app.reviewPos = pos;
            window.localStorage.setItem('reviewPos', pos);
    } else {
        app.seldomReviewPos = pos;
        window.localStorage.setItem('seldomReviewPos', pos);
    }
}

function setSeldomVerses (verseList) {
    app.seldomVerseList = _.clone(verseList);
    window.localStorage.setItem('seldomVerses', JSON.stringify(verseList));
}

function getSeldomVerses () {
    let verses = JSON.parse(window.localStorage.getItem('seldomVerses'));
    if (!verses || verses === "undefined") {
        verses = app.userPreferences.verseBucket.seldomCurrent;
    }
    app.seldomVerseList = _.clone(verses);
    return verses;
}


function firstVerse() {
    let reviewCardPos = getReviewCardPos();
    // the saved position can be past the end when today's list is shorter
    if (!(reviewCardPos >= 0 && reviewCardPos < mldisplay.reviewVerseFlowVerses.length)) {
        reviewCardPos = 0;
    }
    mldisplay.reviewVerseFlowPos = reviewCardPos * 2;
    mldisplay.reviewVerseFlowPos = mldisplay.reviewVerseFlowPos - 2;

    app.verse = getVerseById(mldisplay.reviewVerseFlowVerses[reviewCardPos]);
    if (app.verse) { // slideForward skips a card that is not on this device
        app.verse.scriptureOrig = _.clone(app.verse.scripture);
        app.verse.scriptureBlank = blankWords (app.verse.scripture);
    }

    slideForward();
    showNote(function (note){
        getNoteCB(note);
        app.flipStatus = false;
    });
}


function slideBackward() {
//	mlShowPage('review');
    updateNote();
    app.lastVerse = false;
    app.userPreferences.setPos = true;
    $('.flip-card-inner').removeClass('flip-card-back');
    checkValidReviewPos();
    if (mldisplay.reviewVerseFlow.length > 0) {
        if (mldisplay.reviewVerseFlowPos % 2 !== 0) {
            mldisplay.reviewVerseFlowPos--;
        }
        mldisplay.reviewVerseFlowPos -= 2;
        if (mldisplay.reviewVerseFlowPos < 0) {
            mldisplay.reviewVerseFlowPos = mldisplay.reviewVerseFlow.length - 1;
        }
        mlConsoleLog('slideBackward pos = ' + mldisplay.reviewVerseFlowPos);
        setReviewCardPos(mldisplay.reviewVerseFlowPos / 2);
        app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
        if (app.verse) {
            prepareVerseDisplay();
        }
//		memlokServer.verseAction(app.verse, 'reviewPicture');

    }
    if (app.os === 'android') {
        cordova.plugins.Keyboard.hide();
    }

}

function flipInPlacePicture() {
    flipInPlace('text', 'flip');
//	memlokServer.verseAction(app.verse, 'reviewText');
}

function flipInPlaceText() {
    flipInPlace('picture', 'flip');
//	memlokServer.verseAction(app.verse, 'reviewPicture');
}

function flipInPlace(pageToDisplay) {
    handleLicenseDisplay();
}

function redisplayCardPage() {
    checkValidReviewPos();
    if (mldisplay.reviewVerseFlow.length > 0) {
        app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
        if (mldisplay.reviewVerseFlowPos % 2 === 0) {
            renderTextCard(app.verse);
            renderImageCardDisplay(app.verse); // last: it attaches the swipes to both sides
            displayVersePicture();
        } else {
            //renderTextCard(app.verse);
            displayVerseText();
        }
    }
}


function renderVerses(verseListIn, displayListIn, doPrint) {
    var verseList = _.cloneDeep(verseListIn);
    app.verseList = _.cloneDeep(verseListIn);
    var displayList = displayListIn || 'topicVersesList';
    app.displayList = displayList
    app.displayBibleVersion = app.displayBibleVersion || app.userPreferences.version || 1;
    var displayBibleVersion = parseInt(app.displayBibleVersion);
    displayList = '#' + displayList;
    app.currentSelectVerse = _.clone(verseList);
    var source = $("#verses-template").html();
    ;
    if (doPrint === true) {  //Change the source when printing the page
        if (app.os === 'ios') {
            source = $("#verses-template-min").html();
        } else {
            source = $("#verses-template-min-android").html();
        }
    }
    var template = Handlebars.compile(source);

    _.forEach(verseList, function (verse, pos) {
        if (verse) {
            verse.ID = verse.ID || verse.id;
            verse.bible_id = parseInt(verse.bible_id);
        }
    });
    verseList = _.filter(verseList, {'bible_id': displayBibleVersion})

    if (!verseList) {
        return;
    }
    var data = {
        verses: []
    };
    var coreId;
    var verse;
    var coreIdList = [];

    _.forEach(verseList, function (verse) {
        if (verse.coreId) {
            coreIdList.push(verse.coreId);
        }
    });

    // pull the core verse if edited version exists
    //This is clean up code that is rarely used

    _.forEach(verseList, function (verse, pos) {
        if (verse) {
            verse.height = app.verseHeight;
            verse.width = app.verseWidth;
            verse.btnSize = app.btnTextSize.toString();
            _.forEach(coreIdList, function (coreId) {
                if (parseInt(verse.ID) === parseInt(coreId) &&
                    !verse.coreId) {
                    _.pullAt(verseList, pos);
                }
            });
        }
    });

    verseList = sortVerseList(verseList);

    if (verseList.length === 0) {
        $(displayList).empty().html('<p class="ml-search-message userFontSize">' +
            (displayList === '#wordSelectList' ? property.noWordSearchResults : property.noVersesAvailable) + '</p>');

        localizeHTMLReplace(addVersesProperties);
        updateAppCSS();

        return;
    }

    addVerses(verseList, data);
    setCardDisplayState(data);
    Handlebars.registerHelper('imageHeight', function () {
        return 3 * parseFloat(app.userSession.fontSize);

    });

    Handlebars.registerHelper('version', function () {
        var version = mlConstants.verseVersions[this.bible_id];
        return version;
    });

    Handlebars.registerHelper('showVerseIdTopics', function () {
        var verseString = '';
        if (parseInt(this.ID) > 99999) {
            verseString = ' [' + property.userVerse + ' ' + this.ID + ']';
        }
        return verseString;
    });

    Handlebars.registerHelper('addToWaitList', function () {
        return 'addToWaitList  (' + this.id + ');';
    });


    Handlebars.registerHelper('sendVerseToshare', function () {
        return 'shareFromSelectVerse  (' + this.id + ');';
    });

    Handlebars.registerHelper('copyVerseForMe', function () {
        return 'copyFromSelectedVerse  (' + this.ID + ');';
    });

    Handlebars.registerHelper('verseNotInReview', function () {
        return positionInList(allMyReviewVerses(), this.id) < 0;
    });

    $(displayList).empty().html(template(data));

    localizeHTMLReplace(addVersesProperties);
    updateAppCSS();
    prepareDisplayFeatures();
    hideFeaturesForAndroid();

    $('.jsEditThisVerseCore').unbind().bind('click', function (e) {
        setEditCardHeader();
        app.startPointCardCreate = _.last(app.browserHistory)
        $('.jsElShowCoreEdit').show();
        $('.jsElShowEdit').hide();
        $('.jsElSaveVerseNew').hide();
        $('.jsElSaveVerseEdit').hide();
        app.verseEdit = true;
        app.coreEdit = true;
        $('.jsElCoreSave').attr('disabled', 'disabled');
        setupUpSearchArray()
        var id = e.currentTarget.id.slice(1);
        var fromTopicList = app.currentPage === 'topicVerses' && app.currentSelection.collection === 'topic';
        setupVerseToEdit(id, fromTopicList ? app.currentSelection.list : '');
    });

    $('.jsRevertThisVerseCore').unbind().bind('click', function (e) {
        var id = e.currentTarget.id.slice(2);
        setupVerseToRevert(id);
    });

    if (app.iOSLandscape === true) {
        setAppHeight($(displayList));
    }

}

function renderIntroVerses(verseList) {
    app.currentSelectVerse = _.clone(verseList);
    var source = $("#verses-template-intro").html();
    var template = Handlebars.compile(source);
    if (!verseList) {
        return;
    }
    var data = {
        verses: []
    };


    if (verseList.length === 0) {
        $('#topicVersesList').empty().html('<p class="ml-search-message userFontSize">' + property.noVersesAvailable + '</p>');

        localizeHTMLReplace(addVersesProperties);
        updateAppCSS();
        return;
    }


    addVerses(verseList, data);

    Handlebars.registerHelper('imageHeight', function () {
        return 3 * parseFloat(app.userSession.fontSize);

    });

    Handlebars.registerHelper('version', function () {
        var version = mlConstants.verseVersions[this.bible_id];
        return version;
    });

    Handlebars.registerHelper('showVerseIdTopics', function () {
        var verseString = '';
        if (parseInt(this.ID) > 99999) {
            verseString = ' [' + property.userVerse + ' ' + this.ID + ']';
        }
        return verseString;
    });


    $('#topicVersesList').empty().html(template(data));

    localizeHTMLReplace(addVersesProperties);
    updateAppCSS();
    prepareDisplayFeatures();


}