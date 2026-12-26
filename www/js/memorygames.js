/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 1/2/13
 * Time: 6:34 PM
 * To change this template use File | Settings | File Templates.
 */

var GGlobalTimer = null;

//setInterval(gameTimer, 1000);
function gameTimer() {
    GGameTracker.totalTime++;
}

var GGameTracker = {
    gameName: "",
    words: 0,
    startTime: 0,
    endTime: 0,
    totalTime: 0,
    totalMisses: 0,
    correctClicks: 0,
    startTimer: false
};

function storeGameResults(gameTracker) {
    var gameInfo = {
        "userId": app.userPreferences.userId,
        "verseId": gameTracker.verseId,
        "reference": generateReference(memlokDB.getVerseById(gameTracker.verseId)),
        "gameName": gameTracker.gameName,
        "reviewDate": moment().format(),
        "duration": gameTracker.totalTime,
        "mistakes": gameTracker.totalMisses,
        "words": gameTracker.words
    };
    memlokServer.putGameInfo(gameInfo, function () {
        renderGameResults(app.gameVerse, app.userPreferences);
        }
    )
}

function resetGameMonitor() {
    GGameTracker.gameName = "";
    GGameTracker.words = 0;
    GGameTracker.startTime = 0;
    GGameTracker.endTime = 0;
    GGameTracker.totalTime = 0;
    GGameTracker.totalMisses = 0;
    GGameTracker.correctClicks = 0;
    GGameTracker.startTimer = false;
}


//do the fill in blank for words

function prepareBlanksText(inText, classString, wordLength) {
    var outTextArray,
        outText = "",
        changedText = "",
        modifyTemp = "",
        firstCharacter = "",
        classInsertString = "<span " + "class='" + classString + "'>",
        blankWords = [];

    outTextArray = inText.replace(/(\r\n|\n|\r)/gm, " ").split(" ");

    $.each(outTextArray, function (pos, itemValue) {
        if (itemValue.length > wordLength && itemValue.indexOf("'") < 0) {
            modifyTemp = changedText;
            var blanks = itemValue.replace(/./gi, "_");
            modifyTemp += "<span class='showBlanks' data-word='" + itemValue + "'> " + blanks + " </span>";
            blankWords.push(itemValue);

        } else {
            modifyTemp = "<span>" + itemValue + " " + "</span>";
            modifyTemp = modifyTemp.replace(/<span>/gi, classInsertString);
        }

        outText += modifyTemp;

    });
    return outText;

}


function prepareBlanksButtons(inText, wordLength) {

    var outTextArray,
        blankWords = [],
        blankSelectWordsButtons = "";

    outTextArray = inText.replace(/(\r\n|\n|\r)/gm, " ").split(" ");

    $.each(outTextArray, function (pos, itemValue) {
        if (itemValue.length > wordLength && itemValue.indexOf("'") < 0) {
            blankWords.push(_.trim(itemValue));
        }
    });

    blankWords = blankWords.sort(function (x, y) {
        var a = String(x).toUpperCase();
        var b = String(y).toUpperCase();
        if (a > b) {
            return 1;
        }
        if (a < b) {
            return -1;
        }
        return 0;
    });

    $.each(blankWords, function (pos, itemWord) {
        blankSelectWordsButtons += '<button type="button" class="ml-game-word userFontSize" ' +
            'onclick="checkAndFillBlank()">' + itemWord + '</button>';
    });

    return blankSelectWordsButtons;

}

//click on a button to fill the first left to right blank
function checkAndFillBlank() {
    var myButton,
        domTarget,
        buttonText,
        firstBlank,
        dataWord,
        durMin,
        durSec,
        durMSec,
        message;

    if (GGameTracker.startTimer === false) {
        GGameTracker.startTimer = true;
        GGameTracker.startTime = moment();
    }
    myButton = event.srcElement;
    domTarget = event.target;
    buttonText = myButton.outerText.trim();
    firstBlank = $(domTarget).parentsUntil('.jsGameDiv').find(".showBlanks").first();
    dataWord = firstBlank.attr('data-word').trim();

    if (buttonText.toLowerCase() == dataWord.toLowerCase()) {
        speakWord(buttonText);
        firstBlank.removeClass('showBlanks');
        firstBlank.html(dataWord + " ");
        $(myButton).addClass('ml-game-word-used');
        GGameTracker.correctClicks++;
        if (GGameTracker.correctClicks === GGameTracker.words) {
            GGameTracker.endTime = moment();
            GGameTracker.endTime2 = moment();
            GGameTracker.endTime3 = moment();

            GGameTracker.msTime = GGameTracker.endTime.subtract(GGameTracker.startTime, 'milliseconds').format('SSSS');
            GGameTracker.sTime = GGameTracker.endTime2.subtract(GGameTracker.startTime, 'seconds').format('s');
            GGameTracker.minTime = GGameTracker.endTime3.subtract(GGameTracker.startTime, 'minutes').format('m');
            durSec = parseFloat(GGameTracker.sTime);
            durMSec = parseFloat(GGameTracker.msTime / 10000);
            durMin = parseFloat(GGameTracker.minTime * 60);
            GGameTracker.totalTime = parseFloat(durSec + durMSec + durMin).toFixed(4);
            message = (property.memlokGameFinished + GGameTracker.totalTime);
            BootstrapDialog.alert({
                title: property.memlokGameFinishedTitle,
                message: message,
                cssClass: 'ml-game-finished',
                type: BootstrapDialog.TYPE_WARNING, // <-- Default value is BootstrapDialog.TYPE_PRIMARY
                closable: false, // <-- Default value is false
                draggable: true, // <-- Default value is false
            });
            storeGameResults(_.cloneDeep(GGameTracker));

        }

    } else {
        GGameTracker.totalMisses++;
    }

}

//reset buttons and show the selected button
function selectPracticeButtons(selectorOfButton) {
    $('#showShowId').attr("data-theme", "c").removeClass("ui-btn-up-b").addClass("ui-btn-up-c");
    $('#showBlanksId').attr("data-theme", "c").removeClass("ui-btn-up-b").addClass("ui-btn-up-c");
    $('#showOrderId').attr("data-theme", "c").removeClass("ui-btn-up-b").addClass("ui-btn-up-c");

    $(selectorOfButton).attr("data-theme", "c").removeClass("ui-btn-up-c").addClass("ui-btn-up-b");

    $('#myShowPractice').addClass("verseHidden");
    $('#myShowBlanksId').addClass("verseHidden");
    $('#myShowOrderId').addClass("verseHidden");
}

//show the show phrase practice verse


function showShow(display) {
    $('#practiceShowText').empty().html(prepareReviewText(app.gameVerse.scripture, 'practicePhraseHidden', display));
    setFontSizeInHTML();
    $('.practiceShowReferenceShow').empty();
    $('.practiceShowReferenceShow').html(prepareReviewText(generateReference(app.gameVerse), 'practicePhraseHidden', display));
    $('#myShowPractice').removeClass("verseHidden");
}

function showScreen(display) {
    $('#practiceShowText').empty().html(prepareReviewText(app.gameVerse.scripture, 'practicePhraseHidden', display));
    setFontSizeInHTML();
    $('.practiceShowReferenceShow').empty();
    $('.practiceShowReferenceShow').html(prepareReviewText(generateReference(app.gameVerse), 'practicePhraseHidden', display));
    $('#myShowPractice').removeClass("verseHidden");
}

function showScreenCapture(display) {
    $('#practiceScreenDumpText').empty().html(prepareReviewText(app.gameVerse.scripture, '', display));
    setFontSizeInHTML();
    $('.practiceShowReferenceScreen').empty().html(prepareReviewText(generateReference(app.gameVerse), '', display));
    $('#myShowDump').removeClass("verseHidden");
}

//show the show blanks practice verse

function showBlanks() {
    $('.practiceShowBlanksReference').empty().html(generateReference(app.gameVerse));
    $('#practiceShowBlanks').empty().html(prepareBlanksText(app.gameVerse.scripture, 'verseBlankAndLine', mlConstants.reviewWordLength));
    $('#blankSelectWords').empty().html(prepareBlanksButtons(app.gameVerse.scripture, mlConstants.reviewWordLength));
    setFontSizeInHTML();
    $('#myShowBlanksId').removeClass("verseHidden");

}

//show the show only blanks for practice verse

function showOrder() {
    var wordLengthToShow = 0;
    $('#practiceShowOrderReference').empty().html(memlokDB.verse.reference);
    $('#practiceShowAllBlanks').empty().html(prepareBlanksText(app.gameVerse.scripture, 'verseBlankAndLine', wordLengthToShow));
    $('#practiceShowOrder').empty().html(prepareBlanksButtons(app.gameVerse.scripture, wordLengthToShow));
    setFontSizeInHTML();
    showVolume();

}


//show the phrase in a review
function hidePhrase() {
    var theHidden;
    theHidden = $(".practicePhraseShow");
    if (theHidden.length > 0) {
        $(theHidden.get(theHidden.length - 1)).removeClass("practicePhraseShow");
        $(theHidden.get(theHidden.length - 1)).addClass("practicePhraseHidden");

    }

}

function showVolume() {
    $('.jsElSoundOn').unbind().bind('click', function (event) {
        $('.jsElSoundOn').hide();
        $('.jsElSoundOff').show();
        setSoundSetting(true);
    })
    $('.jsElSoundOff').unbind().bind('click', function (event) {
        $('.jsElSoundOff').hide();
        $('.jsElSoundOn').show();
        setSoundSetting(false);
    })
}

function showPhrase() {
    var theHidden;
    theHidden = $(".practicePhraseHidden");
    if (theHidden.length > 0) {
        $(theHidden.get(0)).addClass("practicePhraseShow");
        $(theHidden.get(0)).removeClass("practicePhraseHidden");
        speakWord(theHidden[0].innerHTML);
    }

}

function hideAllPhrases() {
    var theHidden;
    theHidden = $(".practicePhraseShow");
    while (theHidden.length > 0) {
        hidePhrase();
        theHidden = $(".practicePhraseShow");
    }
}

function showAllPhrases() {
    var theHidden;
    theHidden = $(".practicePhraseShow");
    while (theHidden.length > 0) {
        showPhrase();
        theHidden = $(".practicePhraseShow");
    }
}
