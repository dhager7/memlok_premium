/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 12/12/13
 * Time: 7:10 PM
 * To change this template use File | Settings | File Templates.
 */

function searchVersesHaveWord() {
    var verses;
    app.reset = false;
    var searchText = _.trim($('#containsWords').val());
    if (searchText.length === 0) {
        return false;
    }
    verses = searchForWordVerses(searchText) || [];
    return verses;
}

function searchForWordVerses(searchString) {
    var verseText, searchArray, regSearchString = '', reg, verses;
    searchArray = mlWords(searchString.toLowerCase());
    _.forEach(searchArray, function (n) {
        regSearchString += '(?=.*' + n + ')'
    })
    reg = new RegExp(regSearchString, "gmi");

    verses = _.filter(allVerses, function (verse) {
        if (verse && verse.scripture) {
            verse.reference = generateReference(verse);
            verseText = " " + verse.scripture.toLowerCase();
            return (verseText.search(reg) > -1);
        } else {
            return false;
        }
    })
//    verses = _.sortBy(_.uniq(),'reference');
    return verses;
}

function readBibleBookList(book, version, noCache) {
    if (!noCache) {
        app.currentSelection = {};
        app.currentSelection.list = book;
        app.currentSelection.collection = 'book';
        app.currentSelection.version = version;
    }
    var versionId = version || app.newUserObj.version || parseInt(app.userPreferences.version) || 1,
        verses;
    $('.HTMLTopicOrBook').empty().html(book);
    setSessionProp('versesSelectFuncArg', book);

    if (app.intro === false && !licensed()) {
        versionId = 1;
    }
    verses = setupUpSearchArrayBook(book, versionId);

//    setupUpSearchArray();
//    verses = _.cloneDeep(allVerses);
    verses = _.sortBy(_.filter(verses,{book: book, bible_id: versionId}), 'bible_ref_id_start');
    _.forEach(verses, function (verse) {
        setReferences(verse);
    });
    verses = _.sortBy(verses, 'bible_ref_id_start');
    verses = mlUniqBy(verses, 'id')
    app.chooseVerseList = verses;
    //todo: may be needed
    //$('.jsBackFromVerses').unbind().bind('click', function () {
    //	mlShowPage('books');
    //});

    displayVersesToSelect(verses, versionId, book, 'books');
}

function readTopicList(topic, inVersion, setCache) {
    var version = inVersion || app.newUserObj.version || app.userPreferences.version;
    var useCache = setCache || true;
    if (useCache) {
        app.currentSelection = {};
        app.currentSelection.list = topic;
        app.currentSelection.collection = 'topic';
        app.currentSelection.version = version;
    }
    var versionId = version || parseInt(app.userPreferences.version) || 1,
        verses;

    if (typeof versionId === 'string') {
        versionId = parseInt(versionId);
    }

    if (app.intro === false && !licensed()) {
        versionId = 1;
    }

    if (app.license && app.license.expired && (app.license.expired === 'true' || app.license.expired === true)) {
        versionId = 1;
    }

    $('.HTMLTopicOrBook').empty().html(topic);
    setSessionProp('versesSelectFuncArg', topic);
    verses = null;
    // A '0' versionId means to get all the topic verses

    memlokServer.getTopicVerses(topic, versionId, function (inVerses) {
        inVerses = _.sortBy( inVerses, 'bible_ref_id_start');
        inVerses = mlUniqBy(inVerses, 'ID');
        app.chooseVerseList = _.cloneDeep(inVerses);
        displayVersesToSelect(inVerses, versionId, topic, 'topics');

    });


    //todo: may be needed
    $('.jsBackFromVerses').unbind().bind('click', function () {
        mlShowPage('topics');
    });


}

function displayCurrentList() {
    if (app.currentSelection.collection === 'book') {
        readBibleBookList(app.currentSelection.list, app.currentSelection.version, false);
    } else {
        readTopicList(app.currentSelection.list, app.currentSelection.version, false);
    }

    // for both
    app.browserHistory = ['review', 'review'];
    mlShowPage('topicVerses');
}

function displayCurrentListAfterEdit() {
    if (app.currentSelection.collection === 'book') {
        readBibleBookList(app.currentSelection.list, app.currentSelection.version, false);
    } else {
        readTopicList(app.currentSelection.list, app.currentSelection.version, false);
    }

}

function setTopicVersion(version, verses) {
    app.displayBibleVersion = version || app.displayBibleVersion || 1;
    var bibleVersion;
    //todo: put this in for licensing of release
    var topicNumber = 0;
    var topic, cardTopics;
    var sortedAllVerses
    if (app.intro === false) {
        if (licensed()) {
            bibleVersion = app.userPreferences.version;
            if (!bibleVersion) {
                app.userPreferences.version = 1;
                setPref('version', 1);
            }
            if (version) {
                bibleVersion = version;
            }
        } else {
            bibleVersion = 1;
        }


        if (app.license && app.license.expired && (app.license.expired === 'true' || app.license.expired === true)) {
            bibleVersion = 1;
        }
    }
    app.displayBibleVersion = bibleVersion;

    if (app.currentSelection.collection === 'topic' ) {

        memlokServer.getTopicVerses (app.currentSelection.list, bibleVersion, function (verses) {
            verses = _.sortBy( verses, 'bible_ref_id_start');
            verses = mlUniqBy(verses, 'bible_ref_id_start');
            app.chooseVerseList = _.cloneDeep(verses);
            if (app.intro === true) {
                renderIntroVerses(verses);
            } else {
                renderVerses(verses);
            }
            highLightVersion(bibleVersion);

        })
    } else {


        if (app.intro === true) {
            renderIntroVerses(verses);
        } else {
            renderVerses(verses);
        }
        highLightVersion(bibleVersion);
    }

    return bibleVersion;
}


function setSearchVersion(version) {

    app.displayBibleVersion = app.displayBibleVersion || 1;
    var bibleVersion, verses;
    //todo: put this in for licensing of release

    if (app.intro === false) {
        if (licensed()) {
            bibleVersion = app.userPreferences.version;
            if (!bibleVersion) {
                app.userPreferences.version = 1;
                setPref('version', 1);
            }
            if (version) {
                bibleVersion = version;
            }
        } else {
            bibleVersion = 1;
        }


        if (app.license && app.license.expired && (app.license.expired === 'true' || app.license.expired === true)) {
            bibleVersion = 1;
        }
    }

    app.displayBibleVersion = bibleVersion;
    verses = searchVersesHaveWord();
    renderVerses(verses, 'wordSelectList');
    highLightVersion(bibleVersion);


    return bibleVersion;
}

function highLightVersion(version) {
    var versionNumber = 1, totalVersions = 6;
    while (versionNumber <= totalVersions) {
        $('.version-' + versionNumber).removeClass('ui-header-btn-selected');
        versionNumber++;
    }
    versionNumber = version;
    $('.version-' + versionNumber).addClass('ui-header-btn-selected');
}

function displayVersesToSelect(verses, version, heading, organization) {
    var versionNumber = 1, totalVersions = 5;
    var verse;
    _.forEach(verses, function (verse) {
        setSecondImage(verse);
    });
    var data = {};
    data.title = heading.toUpperCase();
    if (app.intro === true) {
        data.blank = true;
    } else {
        data.back = true;
    }
    if (app.intro === true) {
        data.template = '#nav-header-verse-template-intro';

    } else {
        data.template = '#nav-header-verse-template';

    }


    data.location = '#topicVersesHeader';
    renderNavHeader(data);

    version = setTopicVersion(version, verses);
    if (app.intro === true) {
        $('#selectVersion').hide();
    }
    highLightVersion(version);
    addVerseEventHandlers(organization);
    mlShowPage('topicVerses');
    if (data.title.length > 15) {
        $('#navTitle').css('font-size', '1rem');
    }
    iosDeviceFixes();
    if (app.intro === true) {
        //    $('.ml-nav-header-single').css('top-padding', '40px');
        if (app.device && app.device.model && (app.device.model.search('iPhone9,1') >= 0 ||
            app.device.model.search('iPhone14,6') >= 0 ||
            app.device.model.search('iPhone8,4') >= 0 ||
            app.device.model.search('iPhone12,8') >= 0)) {
            $('.ml-nav-header-b6').css('height', '40px');
            $('.verse-select-header-6').css('height', '10px');
        }
        if (app.device && app.device.model && (notchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.game-margin').css('top-margin', '8rem');
            $('.verse-select-header-6').css('height', '10px');
        }
    } else {
        if (app.device.model && app.device.model.search('iPad') >= 0) {
            $('#topicVerses').css('margin-top', '40px');
            $('.ml-nav-header-b6').css('height', '120px');

        } else {
            $('#topicVerses').css('margin-top', '0');
        }

    }

    if (app.os === 'android') {
        $('.ml-nav-header-b6').css('height', '80px');
        $('.verse-select-header-6').css('height', '100px');

    }

    // The spacer clears the fixed header. The intro header is not fixed and already
    // takes up its own room, so on every device it only needs a small gap.
    // minHeight: memlok.css keeps the spacer at least 100px tall for the fixed header.
    $('.verse-select-header-6').css('min-height', app.intro === true ? '0' : '');
    if (app.intro === true) {
        $('.verse-select-header-6').css('height', '10px');
    }

}


function addCardToMemoryList(idOfCard, reference, bible_id) {
    renderVerseAdd(idOfCard, reference, bible_id);
}

function updateProfileDates() {

    var todayDate = getMemLokDate();
    var todayHour = [];
    app.userPreferences.verseReviewDays = app.userPreferences.verseReviewDays || [];
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];
    app.userPreferences.allReviewHours = app.userPreferences.allReviewHours || [];
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];
    if (app.userPreferences.verseReviewDays.indexOf(todayDate) < 0) {

        // used to track when another verse should be added.
        app.userPreferences.verseReviewDays.push(todayDate);
        app.userPreferences.verseReviewDays = _.uniq(app.userPreferences.verseReviewDays);
        memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    }
    if (app.userPreferences.allReviewDays.indexOf(todayDate) < 0) {
        // track every day a person has memorized
        app.userPreferences.allReviewDays.push(todayDate);
        app.userPreferences.allReviewDays = _.uniq(app.userPreferences.allReviewDays);

        todayHour.push(new Date().getHours());
        app.userPreferences.allReviewHours = _.union(app.userPreferences.allReviewHours, todayHour);
        writeUserProfile();
        memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    }

//    else {
//        app.lastVerse = false;
 //   }
}


function addCardToBucket(cardId, bucketName, verseBucket) {
    var bucket = verseBucket;
    var propName = bucketName.toLowerCase();
    var dailyPush, dailyPop, occasionalShift;
    bucket.daily = bucket.daily || [];
    bucket.frequent = bucket.frequent || [];
    bucket.occasional = bucket.occasional || [];
    bucket.seldom = bucket.seldom || [];
    bucket.frequentRandom = bucket.frequentRandom || [];
    bucket.occasionalRandom = bucket.occasionalRandom || [];
    bucket.seldomRandom = bucket.seldomRandom || [];
    if (propName === 'daily') {
        bucket.daily.unshift(cardId);
        bucket.daily = _.uniq(bucket.daily);
        while (bucket.daily.length > parseInt(app.userPreferences.dailyCardsPD)) {
            dailyPop = bucket.daily.pop();
            bucket.frequent.push(dailyPop);
        }
    }
    if (propName === 'frequent') {
        bucket.frequent.push(cardId);
        bucket.frequentRandom.push(cardId);
    }
    if (propName === 'occasional') {
        bucket.occasional.push(cardId);
        bucket.occasionalRandom.push(cardId);
    }
    if (propName === 'seldom') {
        bucket.seldom.push(cardId);
        bucket.seldomRandom.push(cardId);
    }
    app.userPreferences.syncToken = moment().format();

}

function removeFromTodayRotation(cardId) {
    var cards = [];
    var card = parseInt(cardId);
    cards.push(card);
    card = card.toString();
    cards.push(card);
    _.pull(app.userPreferences.todayRotation.verses, cards);
    _.pull(app.userPreferences.todayRotation.verses, ['']);

    _.forEach(cards, function (card) {
        _.remove(mldisplay.reviewVerseFlow, function (n) {
            return n.id === card;
        })
    });
}

// A review card that is not on this device is skipped for this review only.
// It stays in the user's buckets, so it comes back once the device has it again.
function skipMissingReviewCard(cardId) {
    var cards = [parseInt(cardId), parseInt(cardId).toString()];
    _.forEach(cards, function (card) {
        _.remove(mldisplay.reviewVerseFlow, function (n) {
            return n.id === card;
        });
    });
    memlokServer.action({
        action: 'missingCard',
        cardId: parseInt(cardId)
    });
}

function removeFromBucket(cardId, bucket) {
    //   bucket = fillOutVerseBucket(app.userPreferences)
    var myArray = ['daily', 'frequent', 'occasional', 'seldom', 'seldomRandom', 'occasionalRandom', 'frequentRandom'];
    var cards = [];
    var card = parseInt(cardId);
    cards.push(card);
    card = card.toString();
    cards.push(card);

    _.forEach(cards, function (card) {
        _.forEach(myArray, function (arrayName) {
            if (bucket[arrayName] && bucket[arrayName].indexOf(card) >= 0) {
                _.pull(bucket[arrayName], card);
            }
        });
    });
    app.userPreferences.syncToken = moment().format();
}

function notInBucket(verses, cardId) {
    var cardIndex = -1;
    var card = parseInt(cardId);
    cardIndex = verses.indexOf(card);
    if (cardIndex >= 0) {
        return false;
    }
    card = cardId.toString();
    cardIndex = verses.indexOf(card);
    if (cardIndex >= 0) {
        return false;
    }
    return true;
}

function deleteVerseBucket(prefs, cardId) {
    var bucket = prefs.verseBucket;
    removeFromBucket(cardId, bucket);
    removeFromTodayRotation(cardId);
}

function addCardCB(returnObj) {
    app.userPreferences = _.cloneDeep(returnObj.prefs);
    cleanVerseBucket(app.userPreferences);
    writeUserProfile();
}

function addingCardToMemoryList(idOfCard, saveInBucket) {
    var bucketName;
    if (saveInBucket) {
        bucketName = saveInBucket;
    } else {
        bucketName = 'daily';
    }
    app.showSeldom = false;
    addCardToBucket(idOfCard, bucketName, app.userPreferences.verseBucket);
    memlokServer.syncToServer(app.userPreferences, addCardCB);
    app.userPreferences.verseReviewDays = [];
    mldisplay.reviewVerseFlowPos = 0;

    app.lastVerse = false;



}


function addingCardToMemoryListIntro(idOfCard) {
    var cardId = parseInt(idOfCard);
    if (!app.newUserObj.verseBucket) {
        setupVerseBucket(app.newUserObj);
    }
    if (positionInList(app.newUserObj.verseBucket.daily, cardId) === -1) {
        addCardToBucket(cardId, 'daily', app.newUserObj.verseBucket);
    }
    if (app.introPage === 'introPrefs-4') {
        jsNext('booksIntro');
    } else if (app.introPage === 'booksIntro') {
        jsNext('create-account');
    }

}

function updateReviewDates() {

    var todayDate = getMemLokDate();
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];

    app.userPreferences.allReviewHours = app.userPreferences.allReviewHours || [];


    updateProfileDates();
    if (app.userPreferences.allReviewDays.length === 1 || app.userPreferences.allReviewDays.length === 10 || app.userPreferences.allReviewDays.length % 20 === 0 && app.toldAFriend === false) {
        setTimeout(tellAFriend, app.tellFriendDelay);
        app.toldAFriend = true;
    }


    app.userPreferences.verseReviewDays

}

function setBackgroundColor(id, color) {
    $('#' + app.cardDeckChoice).css('background-color', 'white');
    app.isBucketChoice = true;
    app.cardDeckChoice = id;
    $('#' + id).css('background-color', color);
}

function resetBackgroundColor() {
    app.isBucketChoice = !app.isBucketChoice;
    if (app.isBucketChoice === true) {
        $('#' + app.cardDeckChoice).css('background-color', 'white');
        app.isBucketChoice = false;
    }
}

function confirmVerseDelete(id) {
    app.userPreferences.verseBucket.frequent = app.userPreferences.verseBucket.frequent || [];
    var removeText = property.removeVerseText;
    var cardID = id || app.verse.id;
    var verse = getVerseById(cardID);
    var version = bibleVersionParen(verse.bible_id);
    removeText = removeText.replace('%reference%', generateReference(getVerseById(cardID)) + ' ' + version);
    deleteVerseDialog(removeText, cardID);
}

function deleteFromTodayVerses(cardId) {
    cardId = parseInt(cardId)
    _.pull(app.userPreferences.todayRotation.verses, cardId);
    _.pull(app.userPreferences.todayRotation.verses, cardId.toString());
}

function deleteVerseFromMemory(cardId, refreshReview) {
    deleteVerseBucket(app.userPreferences, cardId);
    deleteFromTodayVerses(cardId)
    app.userPreferences.verseReviewDays = [];  //reset for the verse adding prompt
    writeUserProfile();
    memlokServer.syncToServer(app.userPreferences, syncFromServerUpdateCB);
}

function verseBucketLengthReview() {
    var bucket = app.userPreferences.verseBucket;
    var length = 0;

    length = bucket.daily.length + bucket.frequent.length + bucket.occasional.length;
    return length;
}

function verseBucketLengthAll() {
    var bucket = app.userPreferences.verseBucket;
    var length = 0;
    var dailyLength, frequentLength, occasionalLength, seldomLength;
    bucket.daily = bucket.daily || [];
    bucket.frequent = bucket.frequent || [];
    bucket.occasional = bucket.occasional || [];
    bucket.seldom = bucket.seldom || [];
    dailyLength = bucket.daily.length || 0;
    frequentLength = bucket.frequent.length || 0;
    occasionalLength = bucket.occasional .length || 0;
    seldomLength = bucket.seldom.length || 0;


    length = dailyLength + frequentLength + occasionalLength + seldomLength;

    return length;
}