/**
 * Created by delmarhager on 4/8/15.
 */




//allReviewdays are all the days you review so it is the total of all reviews
// reviewDates keep track of the daily reviews so we know when to prompt
//   the user for another card. It is reset when a new card is needed.
function addReviewDate() {
    var todayDate = getMemLokDate();
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];
    if (app.userPreferences.allReviewDays.indexOf(todayDate) < 0) {
        app.userPreferences.allReviewDays.push(todayDate);
        app.userPreferences.allReviewDays = _.uniq(app.userPreferences.allReviewDays);
        memlokServer.syncToServer(app.userPreferences, syncFromServerCB);

    } else {
        memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    }
}

function flipCardInPlace() {
    app.flipStatus = !app.flipStatus;
    if (app.flipStatus) {

        $("#cardImage").show();
        $("#cardText").hide();
    } else {
        if (app.online === true) {
            showNote(getNoteCB);
        }

        $("#cardImage").hide();
        $("#cardText").show();

    }

    //	$('#imageReviewPage').flip(app.flipStatus);


    if (app.flipStatus === true) {
        $('#personalNoteForm').addClass('collapse');
    } else {
        $('#personalNoteForm').removeClass('collapse');
    }
//    showHideOnlineItem();

}

function flipPreviewCardInPlace() {
    app.flipStatus = !app.flipStatus;
    if (app.flipStatus) {

        $("#cardImagePreview").show();
        $("#cardTextPreview").hide();
    } else {

        $("#cardImagePreview").hide();
        $("#cardTextPreview").show();

    }

//    showHideOnlineItem();
}

function sendSocialMediaText(text, title) {
    var fillerText = property.socialFiller;
    memlokServer.action({
        action: 'tellAFriend'
    });
    if (app.desktop === false) {
        if (app.os === 'mac os x') {
            setupSocial({text: text});
        } else {
            var mailBody = text;
            window.plugins.socialsharing.share(mailBody, title, null, null);
        }
    } else {
        setupSocial({text: text, title: title});
    }
}


function setupSpacer(element, imageHeader) {
    var height = element.height(),
        imageHeight = imageHeader.height(),
        shortHeight = window.innerHeight - imageHeight,
        longHeight = height + imageHeight;
    if (height < window.innerHeight) {
        element.css('height', shortHeight + 'px');
    } else {
        element.css('height', longHeight + 'px');
    }
//	updateAppCSS();
}

function addImageCardEvents() {
//	var element = document.getElementById('imageReviewPage');
    mlConsoleLog('addImageCardEvents');
//	setupCardEvents(element, 'verse');
    mlConsoleLog('addImageCardEvents leave');
}


function addTextCardEvents() {
//	var element = document.getElementById('textReviewPage');

    mlConsoleLog('addTextCardEvents');
//	setupCardEvents(element, 'picture');
    mlConsoleLog('addTextCardEvents leave');
}

function gotoReviewPage() {
    app.userPreferences.delayAdd = 1;
    setUserPage();
    renderReview();
}

function checkForAddCard(verse, displayCB) {
    app.userPreferences.numberOfReviewDays = app.userPreferences.numberOfReviewDays || mlConstants.numberOfReviewDays;
    var weekLength = parseInt(app.userPreferences.numberOfReviewDays),
        days;

    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];
    days = app.userPreferences.allReviewDays.length;
    // userPreferences.allReviewDays track the number of review days since a person added a new card.
    // If the reviewDates is greater in length than weekLength then you ask for a new card

    if (days >= weekLength) {
        renderAddVerseMsg();
        memlokServer.action({
                action: 'dailyAddCard'
            }
        );
        app.dismissUpgrade = false;
        checkLicenseExpirationCB(app.license);
    } else {
        removeAddVerseMsg();
        displayCB(verse);
    }
}

function renderImageCard(verse) {
    checkForAddCard(verse, renderImageCardDisplay);
}

function renderSidebar(data) {

    var source = $(data.template).html();
    var template = Handlebars.compile(source);
    $(data.location).empty().html(template());
    showMenuSections();
    setFontSizeInHTML();
    displayHelps();
    localizeHTMLReplace(HTMLProperties);
    hideFeaturesForAndroid();
    app.addEventHandlers();
}

function renderNavHeader(data) {
    var source = $(data.template).html();
    var template = Handlebars.compile(source);
    var htmlData = template(data);
    $(data.location).empty().html(htmlData);
    setFontSizeInHTML();
    displayHelps();
    localizeHTMLReplace(HTMLProperties);
    app.addEventHandlers();
    iosDeviceFixes();
}

function renderTemplate(data) {
    var source = $(data.template).html();
    var template = Handlebars.compile(source);

    $(data.location).empty().html(template(data));
    setFontSizeInHTML();
    displayHelps();
    localizeHTMLReplace(HTMLProperties);
    app.addEventHandlers();
}

function displayVerseCard(doSync, verse) {
    let data = {};
    data.title = 'FLIP CARD';
    /*
        if (app.showSeldom && app.showSeldom === true) {
            data.title = 'SELDOM VERSES';
        }
    */

    data.template = '#review-header-template';
    data.location = '#review-header';
    data.menu = "elSidenav";
    renderNavHeader(data);
    data.template = '#sidebar-template';
    data.location = '.template-sidebar';
    delete (data.menu);
    renderSidebar(data);
    $(".sidenav").css("top", app.sideNavTop);

    var serverSync = true;
    if (doSync !== undefined) {
        serverSync = doSync;
    }
    if (!app.userPreferences) {
        return;
    }
    var source = $("#card-image-template").html();
    var template = Handlebars.compile(source);
    var cardNumber = 1 + Math.floor(mldisplay.reviewVerseFlowPos / 2);
    var cards = mldisplay.reviewVerseFlow.length / 2;
    var sliceValue = -4;
    app.verse = verse;
    data = _.cloneDeep(verse);
    data.assistId = createDictKey(data.id, data.picture_id);
    if (app.userPreferences.prompt === "true" && data) {
        data.prompt = true;
    }
    mlConsoleLog('render card image');
    $('#cardImagePreview').empty();
    $('#cardImage').empty().html(template(data));
    $('.card-background').css('height', app.cardBackHeight.toString() + 'px');
    $('.hint-placement').css('height', app.cardBackHeight.toString() + 'px');
    $('.verseImageLayout').css('width', app.reviewImageWidth.toString() + 'px');
    $('.verseImageLayout').css('height', app.reviewImageHeight.toString() + 'px');
    $('#stopSpeaking').hide();
    setFontSizeInHTML();
    displayHelps();
    $('.elHideArrows').removeClass('ml-show');
    $('.elHideArrows').addClass('ml-hidden');

    localizeHTMLReplace(cardProperties);
    if (cardNumber === 1 && serverSync === true) {
//		memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);
    } else {
        $('.jsElFirstPage').hide();
    }
    iosDeviceFixes();

//	updateAppCSS();
//	$('.cardNumber').html(1 + Math.floor(mldisplay.reviewVerseFlowPos / 2) + ' card: ' + mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos].id);
    // $('.jsElCardNumber').html(cardNumber + " -" + verse.ID);
    var htmlCardNumber = "Card " + cardNumber.toString() + "/" + cards.toString();
    $('.jsElCardNumber').html(htmlCardNumber);

    setupSpacer($('#imageReviewPage'), $('#imageHeader'));
    let cardBackHeight = app.cardBackHeight;
    if (app.os === 'ios') {
        cardBackHeight = cardBackHeight + 300;
    }
    $(".image-card-area").css("height", cardBackHeight.toString() + 'px');

    $('.jsFlipCard').unbind().bind('click', function (event) {
//		$("#card").flip('toggle');
    });


    $('.jsFlipCard').bind('swipeleft', function (event) {
        event.stopPropagation();
        updateNote();
        slideForward();
        if (app.os === 'android') {
            cordova.plugins.Keyboard.hide();
        }
//        showHideOnlineItem();
    });

    $('.jsFlipCard').bind('swiperight', function (event) {
        event.stopPropagation();
        slideBackward();
        if (app.os === 'android') {
            cordova.plugins.Keyboard.hide();
        }
 //       showHideOnlineItem();
    });


    $('.jsReviewScrolling').unbind().bind("click", function (event) {
        event.stopPropagation();
        var element = document.getElementById("scriptureText");
        var scrollHeight = element.scrollHeight;
        app.verseTextScroll += (app.cardBackHeight - app.insideHeight - 50);
        $("#scriptureText").scrollTop(app.verseTextScroll);
        if (app.verseTextScroll > scrollHeight) {
            app.verseTextScroll = scrollHeight - $("#scriptureText").height();
        }
    });


    $('.jsReviewScrollingUp').unbind().bind("click", function (event) {
        event.stopPropagation();
        app.verseTextScroll -= (app.cardBackHeight - app.insideHeight - 50);
        if (app.verseTextScroll < 0) {
            app.verseTextScroll = 0;
        }
        $("#scriptureText").scrollTop(app.verseTextScroll);
    });

//	$('#personalNoteForm').hide();


    $(".jsFlipBackward").unbind().bind('click', function () {
        app.transition = 'slide';
        app.lastVerse = false;
        slideBackward();
 //       showHideOnlineItem();
        $('#flipcard').show();

    });


    prompt = getPref('prompt');

    mlConsoleLog('render card image leave');
    $('.hint-center').css('height', app.hintBoxHeight + 'px');
    if (app.flipStatus === true) {
        $('#personalNoteForm').addClass('collapse');
    } else {
        $('#personalNoteForm').removeClass('collapse');
    }
    $('#personalNoteForm').blur();
    if (app.os === 'android' || app.os === 'ios') {
        try {
            app.keyboard.shrinkView(true);
            app.keyboard.hide();
        } catch (err) {
            //console.log('keyboard error');
        }
    }
    hideFeaturesForAndroid();
    $('#singleHint').removeClass('ml-hidden');
    $('#multiHint').hide();
    $('#verseAssist').hide();
    iosDeviceFixes();
    $('#flipcard').hide();
}

function renderImageCardDisplay(verse, doSync) {
    if (verse && verse.picture_id) {

        if (parseInt(verse.picture_id) > userImagesStartingIndex) {
            pictureId = verse.picture_id;
            if (!app.userImages[parseInt(pictureId)]) {
                memlokServer.getImage(parseInt(pictureId), function (image) {
                    imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
                    displayVerseCard(doSync, verse);
                })
            } else {
                displayVerseCard(doSync, verse);
            }
        } else {
            displayVerseCard(doSync, verse);
        }
    }


}

function renderTextCard(verse) {
    renderTextCardDisplay(verse);
}

function renderTextCardDisplay(verse) {
    if (verse) {
        verse.custom = false;
        if (parseInt(verse.ID) > mlConstants.userVersesStartingIndex) {
            verse.custom = true;
        }
        var source = $("#card-text-template").html();
        var template = Handlebars.compile(source);
        var verseId = parseInt(verse.ID || verse.id).toString();
        mlConsoleLog('render card text');
        app.verseTextScroll = 0;

        app.verse = verse;
        var data = verse;
        setReviewFrequency(verse);
        verse.reference = generateReference(verse) + ' ' + bibleVersionParen(verse.bible_id);
        $('#cardTextPreview').empty()
        $('#cardText').empty().html(template(data));

        setFontSizeInHTML();
        displayHelps();
        localizeHTMLReplace(cardProperties);
        updateAppCSS();
        setupSpacer($('#imageReviewPage'), $('#imageHeader'));
        hideFeaturesForAndroid();
        mlConsoleLog('render card text leave');
        $('.jsFlipText').unbind().bind('click', flipInPlaceText);

        $('.jsFlipText').bind('swipeleft', function (event) {
            event.stopPropagation();
//		mlShowPage('sreview');
            updateNote();
            slideForward();
        });

        app.hasNote = false;

        $('.jsFlipText').bind('swiperight', function (event) {
            event.stopPropagation();
//		mlShowPage('sreview');
            slideBackward();
        });

        $('.text-review-frame').css('height', app.verseFrameHeight.toString() + 'px');
        $('.scrollable-memlok-review').css('height', app.verseFrameHeight.toString() + 'px');
        const ta = document.getElementById('personalNote');

        // Next tick to ensure it’s in the DOM and sized

        requestAnimationFrame(function () {
            // Force reflow and scroll metrics
            void ta.offsetHeight;            // reflow
            ta.style.overflowY = 'auto';     // ensure scrollable
            ta.scrollTop = 1;
            ta.scrollTop = 0; // nudge scroll state
            window.dispatchEvent(new Event('resize')); // some webviews need this
        });


        /*	var width,height;
            height = (parseInt(app.innerHeight)*.40).toString()+"px";
            width = (parseInt(app.innerWidth*.90)).toString()+"px"
            $("#verseImage1").css('height', height) ;
            $("#verseImage2").css('height', height) ;
            $("#verseImage1").css('width', "90%");
            $("#verseImage2").css('width', "90%");*/
//	$('#personalNoteForm').hide();
    }
}

function getVerseBucketReview() {
    var totalReviewVerses = [];
    totalReviewVerses = totalReviewVerses.concat(app.userPreferences.verseBucket.daily,
        app.userPreferences.verseBucket.frequent, app.userPreferences.verseBucket.occasional, app.userPreferences.verseBucket.seldom);
    return totalReviewVerses;
}

function changeBucketIcon(cardId) {
    var verse = getVerseById(cardId);
    setReviewFrequency(verse);
    document.getElementById("changeFrequencyIcon").src = 'assets/' + verse.frequencyImage;
    $("#changeFrequencyIcon").attr("src", 'assets/' + verse.frequencyImage);
}

function moveVerseDialog(cardId, frequency) {
    var totalReviewVerses = [];
    totalReviewVerses = totalReviewVerses.concat(app.userPreferences.verseBucket.daily,
        app.userPreferences.verseBucket.frequent, app.userPreferences.verseBucket.occasional, app.userPreferences.verseBucket.seldom);
    if (frequency === 'nblank.png') {
        return;  // incase someone tries to touch the blank image
    }

    /*
        if (totalReviewVerses.length <= app.userPreferences.maximumCardsPerDay) {
            BootstrapDialog.show({
                title: "MOVING CARDS IS DISABLED",
                message: "As soon as you have more than " + (app.userPreferences.maximumCardsPD || app.userPreferences.maximumCardsPerDay) + " cards in your card deck you will be able to use this feature.",
                draggable: true,
                closable: false,
                buttons: [{
                    label: 'Close',
                    cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                    action: function (dialogItself) {
                        dialogItself.close();
                    }
                }]
            });
            return;
        }
    */

    var verseReference = generateReference(getVerseById(cardId));
    BootstrapDialog.show({
        message: 'Choose a review group for ' + verseReference,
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
                    changeBucket(cardId, 'daily');
                    changeBucketIcon(cardId);
                    dialog.close();
                }
            },
            {
                label: 'Frequent',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    changeBucket(cardId, 'frequent');
                    changeBucketIcon(cardId);
                    dialog.close();
                }
            },
            {
                label: 'Occasional',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    changeBucket(cardId, 'occasional');
                    changeBucketIcon(cardId);
                    dialog.close();
                }
            },
            {
                label: 'Seldom',
                // no title as it is optional
                cssClass: 'ui-btn-dialog-small btn-outline-memlok ',
                action: function (dialog) {
                    changeBucket(cardId, 'seldom');
                    changeBucketIcon(cardId);
                    dialog.close();
                }
            }]
    });
}

function deleteVerseDialog(message, cardId) {
    BootstrapDialog.show({
        title: function () {
            var title = $('<div class="container"><div class="row"><div class="col-10">' + "REMOVE A CARD" + '</div>' +
                '<div class="aright moonfont userFontSize icon-cross ui-btn-dialog-medium-size-btn-message" onclick="BootstrapDialog.closeAll();" style=""></div></div></div>');
            return title;
        },
        closable: false,
        message: message,
        buttons: [{
            label: 'REMOVE',
            action: function () {
                BootstrapDialog.closeAll();
                removeFromImagesList(cardId);
                deleteVerseFromMemory(cardId, true);

            }
        }
        ],
        draggable: true
    });


}

function setupPreview() {
    var source = $("#verse-template").html();
    var template = Handlebars.compile(source);
    var data = {
        verses: []
    };
    var verse;
    getVerseFromForm(data.verses);
    if (data.verses[0].picture_id === 0) {
        data.verses[0].picture_id = 1000;
    }
    $('#previewVerse').empty().html(template(data));
    verse = data.verses[0];
    if (verse && verse.scripture.length > 0 && verse.book.length > 0 && verse.topic.length > 0 && verse.picture_id !== "" && verse.picture_id !== 0) {
        $('.jsElSaveButtons').show();
    }


}

function renderGameImage(verse) {
    var source = $("#game-image-template").html();
    var template = Handlebars.compile(source);
    var showPrompt = true;

//	app.verse = verse;
    var data = verse;

    $('#gameImage').empty().html(template(data));
    $('#gameImage1').empty().html(template(data));
    $('#gameImage2').empty().html(template(data));
    $('#gameImage3').empty().html(template(data));

}

function renderGameImageCapture(verse) {
    var source = $("#game-image-template").html();
    var template = Handlebars.compile(source);
    var showPrompt = true;

//	app.verse = verse;
    var data = verse;

    $('#gameImage').empty().html(template(data));
    $('#gameImage1').empty().html(template(data));
    $('#gameImage2').empty().html(template(data));
    $('#gameImage3').empty().html(template(data));

    source = $("#screen-image-template").html();
    template = Handlebars.compile(source);

    $('#gameImage4').empty().html(template(data));

}

function hideCustomerReview() {
    $('.jsElCustomerReview').hide();
    app.userPreferences.hideReview = true;
    writeUserProfile();
    memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    mlShowPage(browserHistoryBack());
}

function noReviewNow() {
    $('.jsElCustomerReview').hide();
    mlShowPage(browserHistoryBack());
}

function launchReview() {
    hideCustomerReview();
    if (app.os === 'ios' || app.os === 'android') {
        LaunchReview.launch(
            function () {
                hideCustomerReview();

            }
        );
    }
}