/*
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

var app;
var _test = false;
var _trace = 0;
window.memlokServer = memlokServer;
/**
 * Convert a base64 string in a Blob according to the data and contentType.
 *
 * @param b64Data {String} Pure base64 string without contentType
 * @param contentType {String} the content type of the file i.e (application/pdf - text/plain)
 * @param sliceSize {Int} SliceSize to process the byteCharacters
 * @see http://stackoverflow.com/questions/16245767/creating-a-blob-from-a-base64-string-in-javascript
 * @return Blob
 */
function b64toBlob(b64Data, contentType, sliceSize) {
    contentType = contentType || '';
    sliceSize = sliceSize || 512;

    var byteCharacters = atob(b64Data);
    var byteArrays = [];

    for (var offset = 0; offset < byteCharacters.length; offset += sliceSize) {
        var slice = byteCharacters.slice(offset, offset + sliceSize);

        var byteNumbers = new Array(slice.length);
        for (var i = 0; i < slice.length; i++) {
            byteNumbers[i] = slice.charCodeAt(i);
        }

        var byteArray = new Uint8Array(byteNumbers);

        byteArrays.push(byteArray);
    }

    var blob = new Blob(byteArrays, {type: contentType});
    return blob;
}

/**
 * Create a PDF file according to its database64 content only.
 *
 * @param folderpath {String} The folder where the file will be created
 * @param filename {String} The name of the file that will be created
 * @param content {Base64 String} Important : The content can't contain the following string (data:application/pdf;base64). Only the base64 string is expected.
 */
function savebase64AsPDF(folderpath, filename, content, contentType) {
    // Convert the base64 string in a Blob
    var DataBlob = b64toBlob(content, contentType);

    console.log("Starting to write the file :3");

    window.resolveLocalFileSystemURL(folderpath, function (dir) {
        console.log("Access to the directory granted succesfully");
        dir.getFile(filename, {create: true}, function (file) {
            console.log("File created succesfully.");
            file.createWriter(function (fileWriter) {
                console.log("Writing content to file");
                fileWriter.write(DataBlob);
            }, function () {
                alert('Unable to save file in path ' + folderpath);
            });
        });
    });
}


function getSeldomVerseList(seldomCardList, bucket, numberOfCards) {
    numberOfCards = parseInt(numberOfCards);
    var seldomVerses, returnSeldom, seldomRandom;
    if (seldomCardList.length === 0) {
        bucket.seldomRandom = [];
    }
    bucket.seldom = _.uniq(bucket.seldom)
    seldomVerses = _.difference(_.clone(seldomCardList), bucket.seldomRandom);
    if (seldomVerses.length < numberOfCards) {
        seldomRandom = _.clone(bucket.seldomRandom);
        bucket.seldomRandom = [];
        while (seldomVerses.length < numberOfCards && seldomRandom.length > 0) {
            seldomVerses.push(seldomRandom.shift());
        }
    }
    seldomVerses = _.shuffle(seldomVerses);
    returnSeldom = seldomVerses.slice(0, numberOfCards);
    app.seldomReview = _.clone(returnSeldom);  //list of verses being reviewed for seldom, used when exiting review
    returnSeldom = _.uniq(returnSeldom);
//    bucket.seldomRandom = bucket.seldomRandom || [];  // this is now done when a person finishes their random review
//    bucket.seldomRandom = bucket.seldomRandom.concat(returnSeldom);
    bucket.seldomRandom = _.uniq(bucket.seldomRandom)
    return returnSeldom;
}

function testGetSeldom() {
    for (let count = 0; count < 100; count++) {
        let verseList = getSeldomVerseList(app.userPreferences.verseBucket.seldom, app.userPreferences.verseBucket, app.userPreferences.seldomCards);
        console.log(verseList)
    }
}

function viewSeldomVerses(verseList) {
    setupReviewFlow(getSeldomVerses());
    let pos = 0;
    app.verse = getVerseById(verseList[pos]);
    while (!app.verse) {
        pos++;
        app.verse = getVerseById(verseList[pos]);
    }
    memlokDB.verse = _.clone(app.verse);
    resetCardDisplay();
    showNote(function (note){
        getNoteCB(note);
        firstVerse();
        mlShowPage('review');
    });


}

function showSeldomVerses() {
    var verseList;
    app.showSeldom = true;
    getReviewCardPos();
    if (app.seldomReviewPos != 0) {
        viewSeldomVerses(getSeldomVerses());
    } else if (app.online === true) {
        memlokServer.seldomVerses(app.userPreferences, function (verseList) {
            setSeldomVerses(verseList);
            setupReviewFlow(verseList);
            if (mldisplay.reviewVerseFlow.length > 0) {
                viewSeldomVerses(verseList);
                memlokServer.syncFromServer(app.userPreferences.userId,  app.userPreferences.password, function (returnObj) {
                    app.userPreferences = _.cloneDeep(returnObj.prefs);
                });
            } else {
                BootstrapDialog.show({
                    title: "NO SELDOM VERSES",
                    message: "You do not have any seldom verses. Go to the card deck to setup seldom verses.",
                    draggable: true,
                    closable: false,
                    buttons: [{
                        label: 'OK',
                        cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                        action: function (dialogItself) {
                            dialogItself.close();
                            app.showSeldom = false;
                        }
                    }]
                });
            }
        });

    } else {
        if (!app.userPreferences.verseBucket) {
            setupVerseBucket(app.userPreferences);
            app.showSeldom = false;
        }
        app.userPreferences.verseBucket.seldom = app.userPreferences.verseBucket.seldom || [];
        if (app.userPreferences.verseBucket.seldom.length > 0) {
            app.showSeldom = true;
            app.userPreferences.seldomCards = parseInt(app.userPreferences.seldomCards) || mlConstants.seldomCards;
            verseList = getSeldomVerseList(app.userPreferences.verseBucket.seldom, app.userPreferences.verseBucket, app.userPreferences.seldomCards);
            setupReviewFlow(verseList);
            app.verse = getVerseById(verseList[0]);
            showNote(getNoteCB);
            memlokDB.verse = getVerseById(verseList[0]);
            startUser(event);
        } else {
            BootstrapDialog.show({
                title: "NO SELDOM VERSES",
                message: "You do not have any seldom verses. Go to the card deck to setup seldom verses.",
                draggable: true,
                closable: false,
                buttons: [{
                    label: 'OK',
                    cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                    action: function (dialogItself) {
                        dialogItself.close();
                        app.showSeldom = false;
                    }
                }]
            });

        }
    }
}

function showSecondImage() {
    if (!app.editVerse.picture_id) {
        BootstrapDialog.show({
            title: "CHOOSE FIRST IMAGE",
            message: "You have not chosen the first image.",
            draggable: true,
            closable: false,
            buttons: [{
                label: 'Finish',
                cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                action: function (dialogItself) {
                    dialogItself.close();
                }
            }]
        });
        return;
    }
    chooseSegment('#secondVerseImageBtn');
    app.importImage = false;
    $('#secondVerseImageDiv').removeClass('d-none');
    $('#firstVerseImageDiv').addClass('d-none');

    app.secondVerseImage = true;
    app.firstVerseImage = false;

}

function uiReferenceModified() {
    app.uiReferenceModified = true;
}


// Trash icon on the second image: asks before taking the image off the card
function confirmDeleteSecondImage() {
    BootstrapDialog.show({
        title: "DELETE SECOND IMAGE",
        message: property.deleteSecondImage,
        cssClass: 'show-dialog-box',
        draggable: true,
        closable: false,
        buttons: [{
            label: 'DELETE',
            cssClass: 'ui-btn-dialog-small btn-outline-memlok',
            action: function (dialogItself) {
                dialogItself.close();
                app.editVerse.secondImage = 0;
                showEditImages();
            }
        },
            {
                label: 'CANCEL',
                cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                action: function (dialogItself) {
                    dialogItself.close();
                }
            }]
    });
}

// Marks one button of a two-button switch (.ml-segments) as the chosen one
function chooseSegment(selector) {
    $(selector).addClass('ml-segment-on').attr('aria-pressed', 'true')
        .siblings().removeClass('ml-segment-on').attr('aria-pressed', 'false');
}

function showFirstImage() {
    $('#secondVerseImageDiv').addClass('d-none');
    $('#firstVerseImageDiv').removeClass('d-none');
    app.secondVerseImage = false;
    app.firstVerseImage = true;
    chooseSegment('#firstVerseImageBtn');

}

function setSecondImage(verse) {
    var index;
    if (verse.secondImage === undefined) {
        index = _.findIndex(verseImages, function (o) {
            return parseInt(o.id) === verse.id;
        });
        if (index >= 0) {
            verse.secondImage = verseImages[index].picture_id;
        } else {
            verse.secondImage = verse.picture_id;
        }
    }

}

function setsecondImageEdit(verse) {
    var index;
    if (verse.secondImage === undefined) {
        index = _.findIndex(verseImages, function (o) {
            return parseInt(o.id) === verse.id;
        });
        if (index >= 0) {
            verse.secondImage = verseImages[index].picture_id;
        } else {
            verse.secondImage = 998;
        }
    }
}

var GGameName = {
    gameOne: 'fillInBlankFirst',
    gameTwo: 'fillInBlankLine',
    gameThree: 'fillInBlankHard'
};

//clear the user buffers
function clearUserBuffers() {

}


function jsSaveVerse() {
    $('.jsSaveVerse').unbind().bind('click', function () {
        var verse = app.editVerse;
        if (verse && verse.scripture.length > 0 && verse.book.length > 0 && verse.topic.length > 0 && verse.picture_id !== "" && verse.picture_id !== 0) {
            if (app.tryFromEditCustom === true) {
                memlokServer.editVerse(app.editVerse);
                memlokServer.verseAction(app.editVerse, 'update');

            } else {
                memlokServer.addVerse(app.editVerse, saveToMainListCB);
                memlokServer.verseAction(app.editVerse, 'add');
            }
            app.resetNewCardSaveButtons();
            let verseArray = [];
            verseArray.push(verse);
            addUserVerses(verseArray);
            mlShowPage('welcome-user');
        } else {
            BootstrapDialog.show({
                title: "CARD INCOMPLETE",
                message: "You have not entered all of your card information.",
                draggable: true,
                closable: false,
                buttons: [{
                    label: 'Finish',
                    cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                    action: function (dialogItself) {
                        dialogItself.close();
                    }
                }]
            });
        }

//			mlShowPage('main');
    });
}


function isOnline(cb, failCb) {
    if (app.functional === true) {
        memlokServer.isOnline(cb, failCb);
    } else {
        if (failCB) {
            failCb();
        }
    }
}

function isServerFunctional(cb, failCb) {
    memlokServer.isFunctional(cb, failCb);
}


function showHideOnlineItem() {
    memlokServer.isOnline(function () {
        $(".jsElOffline").hide();
        $('.jsElOnline').show();
    }, function () {
        $(".jsElOffline").show();
        $('.jsElOnline').hide();
    });
}

function createUser() {
    var prefs = {};
    prefs.version = '1';
    prefs.kje = false;
    prefs.allReviewDays = [];
    prefs.reviewVerses = []; // will be used for migration to V8 but will be unused after that
    prefs.manSaysShow = true;
    prefs.topicReviewShow = true;
    prefs.dailyCardsPD = mlConstants.dailyCardsPD;
    prefs.numberOfReviewDays = mlConstants.numberOfReviewDays;
    prefs.maximumCardsPerDay = mlConstants.maximumCardsPD;
    prefs.week = 1;
    prefs.randomList = [];
    prefs.waitingVerses = [];
    prefs.rotation = true;
    prefs.prompt = true;
    prefs.generalMessage = true;
    prefs.useNewPics = false;
    prefs.verseBucket = {};
    prefs.verseBucket.daily = [];
    prefs.verseBucket.frequent = [];
    prefs.verseBucket.occasional = [];
    prefs.verseBucket.seldom = [];
    return prefs;
}

function purchaseApp(platform, product) {
    const {store, ProductType, Platform} = CdvPurchase;
    var sku = '16092701'; // default to share 5 forever
    if (platform === Platform.GOOGLE_PLAY) {
        sku = '15120106'; // android uses single forever
    }
    if (app.userPreferences.userId && app.userPreferences.userId !== '') {
        memlokServer.action({
            action: 'in app purchase',
            platform: platform,
            sku: sku,
            userId: app.userPreferences.userId,
            name: app.userPreferences.firstName || ''

        });
        memlokServer.purchase(app.userPreferences.userId, sku, app.userPreferences.firstName || '', product)
    } else {
        console.log('error: Issue with id');
    }

}

function finishPurchase(product, platform) {
    purchaseApp(platform, product);
}

var noNotchiPhones = 'iPhone9,1\n' +
    'iPhone14,6\n' +
    'iPhone10,4\n' +
    'iPhone8,4\n' +
    'iPhone12,8\n';

var notchiPhones = 'iPhone10,3\n' +
    'iPhone11,8\n' +
    'iPhone11,2\n' +
    'iPhone11,6\n' +
    'iPhone12,1\n' +
    'iPhone12,3\n' +
    'iPhone12,5\n' +
    'iPhone13,1\n' +
    'iPhone13,2\n' +
    'iPhone13,3\n' +
    'iPhone13,4\n' +
    'iPhone14,4\n' +
    'iPhone14,5\n' +
    'iPhone14,2\n' +
    'iPhone14,3\n' +
    'iPhone14,7\n' +
    'iPhone14,8\n' +
    'iPhone15,2\n' +
    'iPhone15,3\n' +
    'iPhone15,4\n' +
    'iPhone15,5\n' +
    'iPhone16,1\n' +
    'iPhone17,4\n' +
    'iPhone17,5\n' +
    'iPhone17,5\n' +
    'iPhone18,1\n' +
    'iPhone18,2\n' +
    'iPhone18,3\n' +
    'iPhone18,4\n' +
    'iPhone19,2\n' +
    'iPhone19,3\n' +
    'iPhone17,2\n' +
    'iPhone17,1\n' +
    'iPhone16,2';

function revertFromTopicHeader() {
    if (app.os === 'ios') {
        $('.ml-nav-header-b6').css('height', '65px');
        $('.verse-select-header-6').css('height', '65px');
    } else if (app.os === 'android') {
        $('.ml-nav-header-b6').css('height', '40px');
        $('.verse-select-header-6').css('height', '40px');
    }
    if (app.currentPage === 'wordSelect') {
        if (app.os === 'android') {
            $('.verse-select-header').css('height', '80px');
            $('.word-select-list').css('padding-top', '80px');
        } else if (app.device && app.device.model && (app.device.model.search('iPad') >= 0)) {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.verse-select-header-6').css('height', '100px');
        } else if (app.device && app.device.model && (notchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '130px');
            $('.verse-select-header-6').css('height', '130px');
            $('.game-margin').css('top-margin', '8rem');
        } else if (app.device && app.device.model && (noNotchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.verse-select-header-6').css('height', '100px');
        }
    } else if (app.currentPage === 'topicVerses') {
        if (app.os === 'android') {
            $('.ml-nav-header-b6').css('height', '90px');
            $('.verse-select-header-6').css('height', '90px');

        } else if (app.device && app.device.model && (app.device.model.search('iPad') >= 0)) {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.verse-select-header-6').css('height', '100px');
        } else if (app.device && app.device.model && (notchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '90px');
            $('.verse-select-header-6').css('height', '130px');
            $('.game-margin').css('top-margin', '8rem');
        } else if (app.device && app.device.model && (noNotchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.verse-select-header-6').css('height', '100px');
        }
    } else {
        if (app.os === 'android') {
            $('.ml-nav-header-b6').css('height', '65px');
            $('.verse-select-header-6').css('height', '65px');
        } else if (app.device && app.device.model && (app.device.model.search('iPad') >= 0)) {
            $('.ml-nav-header-b6').css('height', '90px');
            $('.verse-select-header-6').css('height', '90px');
        } else if (app.device && app.device.model && (notchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.verse-select-header-6').css('height', '100px');
            $('.game-margin').css('top-margin', '8rem');
        } else if (app.device && app.device.model && (noNotchiPhones.search(app.device.model) >= 0)) {
            $('.ml-nav-header-b6').css('height', '65px');
            $('.verse-select-header-6').css('height', '65px');
        }

    }
}

function iosDeviceFixes() {
    iphone15fix();
    iphoneNoGapFix();
    iPadFix();
    iphone10fix();
    iphone10VersionFix
    androidFix();
}

function androidFix() {
    if (app.os === 'android' && app.currentPage === 'wordSelect') {
        $('.verse-select-header').css('height', '80px');
        $('.word-select-list').css('padding-top', '100px');

    }
    if (app.os === 'android') {
        $('.add-edit-user').css('padding-top', '4rem');
        $('.header-img').css('margin-top', '-5px');
        $('.card-background').css('background-size', '100% 100%');
        $('.ipad-nav').css('padding-top', '1rem');
    }
}

function iphoneNoGapFix() {
    if (app.os === 'win' || (app.device && app.device.model && (noNotchiPhones.search(app.device.model) >= 0))) {
        $('.ml-nav-header-b6').css('height', '60px');
        $('.verse-select-header-6').css('height', '100px');
        //    $('.header-sticky').css('padding-top', '15px');
        $('.header-sticky-two').css('padding-top', '40px');
        $('.ipad-nav').css('padding-top', '1rem');
        $('.sticky-top').css('margin-top', '40px');
        $('.game-margin').css('margin-top', '6rem');
        $('.add-edit-user').css('padding-top', '2rem');
        if (app.currentPage === 'wordSelect') {
            $('.word-search-header').css('padding-top', '20px');
            $('.verse-select-header').css('height', '100px');
            $('.word-select-list').css('padding-top', '100px');
        }

    }
}


function iphone15fix() {
    if (app.device && app.device.model && (app.device.model.search('iPhone14,8') >= 0 ||
        app.device.model.search('iPhone14,7') >= 0 ||
        app.device.model.search('iPhone15') >= 0 ||
        app.device.model.search('iPhone17') >= 0 ||
        app.device.model.search('iPhone18') >= 0 ||
        app.device.model.search('iPhone19,2') >= 0 ||
        app.device.model.search('iPhone19,3') >= 0 ||
        app.device.model.search('iPhone12') >= 0 ||
        app.device.model.search('iPhone16') >= 0)) {
        $('.ml-nav-header-b6').css('padding-top', 'env(safe-area-inset-top');
        $('.ml-nav-header-b6').css('height', '130px');
        $('.top-element-margin').css('padding-top', '60px');
        $('.header-sticky').css('padding-top', '60px');
        $('.header-sticky-two').css('padding-top', '60px');
        $('.sticky-top').css('margin-top', '15px');
        $('.game-margin').css('margin-top', '12rem');
        $('.custom-cards-page').css('margin-top', '120');
        $('.carousel-top-margin').css('margin-top', '60');
        $('.sidenav').css('top', '4rem');
        $('.add-edit-user').css('padding-top', '2rem');
        $('.finished-review-margin').css('margin-top', '8rem');
        app.sideNavTop = '4rem';
    }
    if (app.device && app.device.model && (notchiPhones.search(app.device.model) >= 0)) {
        $('.ml-nav-header-b6').css('padding-top', '50px');
        $('.add-new-verse-reference').css('margin-top', '100px');
        $('.game-margin').css('top-margin', '8rem');
        $('.custom-cards-page').css('margin-top', '120');
        $('.waiting-verses-list').css('margin-top', '140px');
        $('.finished-review-margin').css('margin-top', '8rem');

        if (app.currentPage !== "topicVerses") {
            $('.ml-nav-header-b6').css('height', '100px');
            $('.verse-select-header-6').css('height', '130px');
            $('.carousel-top-margin').css('margin-top', '40');
            $('.ipad-nav-review').css('padding-top', '40px');

        }
        if (app.currentPage === 'wordSelect') {
            $('.verse-select-header').css('height', '130px');
            $('.word-select-list').css('padding-top', '50px');
        }

    }

}

function iPadFix() {
    if (app.device && app.device.model && (app.device.model.search('iPad') >= 0)) {
        $('.formLabelAssign').css('font-size', '2rem !important');
        $('.ui-btn-text-medium').css('font-size', '2rem');
        $('.ml-nav-header-b6').css('height', '80px');
//        $('.top-element-margin').css('padding-top', '60px');
//        $('.header-sticky').css('padding-top', '60px');
        //       $('.header-sticky-two').css('padding-top', '60px');
        $('.sticky-top').css('margin-top', '95px');
        $('.game-margin').css('margin-top', '12rem');
        $('.sidenav').css('top', '4rem');
        $('.ipad-nav').css('padding-top', '2rem');
        $('.add-new-verse-text').css('margin-top', '80px');
        $('.add-new-verse-reference').css('margin-top', '120px');
        $('.formLabel').css('font-size', '2rem');
        $('.formLabelEmail').css('font-size', '2rem');
        $('.formTitleEmail').css('font-size', '2rem');
        $('input').css('font-size', '2rem');
        $('.custom-cards-page').css('margin-top', '140px');
        $('.verse-select-header-6').css('height', '65px');
        $('.waiting-verses-list').css('margin-top', '80px');
        $('.add-edit-user').css('padding-top', '2rem');
        if (app.currentPage === 'wordSelect') {
            $('.word-search-header').css('padding-top', '20px');
            $('.verse-select-header').css('height', '100px');
            $('.word-select-list').css('padding-top', '100px');
        }
        if (screen.orientation.type.search('portrait') >= 0) {
            $('.verseImageLayout').css('height', '30rem');
            $('.verseImageLayout').css('width', '45rem');
        } else {
            $('.verseImageLayout').css('height', '30rem');
            $('.verseImageLayout').css('width', '45rem');
        }
        app.sideNavTop = '8rem';
    }
}

function iphone10fix() {
// cssiPhone10 = 'padding-top: env(safe-area-inset-top);'
    //https://ayogo.com/blog/ios11-viewport/

    if (app.iphone10 === true) {
        //			StatusBar.hide();
        $('.notch-spacer').css('padding-top', 'env(safe-area-inset-top)');
        $('.top-element-margin').css('padding-top', 'env(safe-area-inset-top');
        $('.ml-nav-header-b6').css('padding-top', 'env(safe-area-inset-top');
        $('.ml-nav-header-b6').css('height', '125px');
        $('.verse-select-header').css('height', '290px');
        $('.sticky-top').css('margin-top', '15px');
        $('.waiting-verses-list').css('margin-top', '140px');
        $('.custom-cards-page').css('margin-top', '140px');
        $('.add-new-verse-reference').css('margin-top', '140px');
        $('.add-new-verse-text').css('margin-top', '140px');
        $('.carousel-top-margin').css('margin-top', '45px');
        $('.game-margin').css('margin-top', '8rem');
        $('.finished-review-margin').css('margin-top', '8rem');
        $('.tutorial-closebtn').css('top', '40px');
        $('#topicVerses').css('margin-top', '60px');
        $('.add-edit-user').css('padding-top', '2rem');
        $('.stickyFooterX').css('padding-bottom', 'env(safe-area-inset-bottom)');
    }
}

function iphone10VersionFix() {
    //used for intro
    if (app.iphone10 === true) {
        //			StatusBar.hide();
        $('.ml-nav-header-b6').css('padding-top', 'env(safe-area-inset-top');
        $('.ml-nav-header-b6').css('height', '125px');
        $('.verse-select-header').css('height', '290px');
        $('.tutorial-closebtn').css('top', '40px');
        $('#topicVerses').css('margin-top', '60px');
    }
}

function openHelpOverlay() {
    mlShowPage('helpPane');
    $(".closebtn").show();
    $(".nextbtn").show();
    app.helpImagePos = 0;
    document.getElementById("myNav").style.width = "100%";
    document.getElementById("myNav").style.zIndex = "10001";
    document.getElementById("myNav2").style.width = "100%";
    document.getElementById("myNav2").style.zIndex = "10000";
    document.getElementById("myNav").style.background = overlayList[app.helpImagePos].image;
    document.getElementById("myNav").style.backgroundSize = "100% 100%";
    document.getElementById("myNav").style.backgroundRepeat = "no-repeat";
    document.getElementById("myNav").style.backgroundPosition = "100% 110%";
    app.helpImagePos++;

}


function setPictureChoice(picture) {
    setPref('useNewPics', picture);
    writeUserProfile();
    mlConsoleLog('setPictureChoice');
    memlokServer.syncToServer(app.userPreferences, function (rObj) {
        syncFromServerCB(rObj);
    });
}


function showHelpOverlay() {
    if (app.helpImagePos >= overlayList.length) {
        closeHelpOverlay();
        $(".closebtn").hide();
        $(".nextbtn").hide();
        app.helpImagePos = 0;
        return;
    }
    document.getElementById("myNav").style.background = overlayList[app.helpImagePos].image;
    document.getElementById("myNav").style.backgroundSize = "100% 100%";
    document.getElementById("myNav").style.backgroundRepeat = "no-repeat";
    document.getElementById("myNav").style.backgroundPosition = "100% 110%";
    app.helpImagePos++;
}

function closeHelpOverlay() {
    mlShowPage('review');
}

function tellAFriendMenu() {
    sendSocialMediaText(property.tellAFriendMessageText);
}

function tellAFriend() {
    BootstrapDialog.confirm({
        title: property.tellAFriend,
        message: property.tellAFriendMessage,
        btnCancelLabel: property.cancel,
        btnOKLabel: property.tell,

        callback: function (result) {
            if (result) {
                sendSocialMediaText(property.tellAFriendMessageText);
            } else {

            }
        },
        draggable: true
    });
}

function showVideo(url) {
    $('.review-button-popup').dropdown("toggle");
    var actions = {
        url: url,
        action: 'video'
    };
    var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

    ref.addEventListener('exit', function () {
        StatusBar.hide();

        setTimeout(function () {
            if (app.os != 'ios') {
                StatusBar.show();
            }
        }, 1000);
    });
//	memlokServer.action(actions);
    return false;
}

function finishAppInit() {

    app.finishInit();
}

function setupChooseTopicPage() {
    memlokServer.getTopics(function (inTopics) {
        app.userSession.allTopics = _.cloneDeep(inTopics);
        var topics = inTopics;
        var source = $("#topic-input-template").html();
        var template = Handlebars.compile(source);
        var topicList = makeTopicList(inTopics);
        var data = {topics: topicList};
        $('#topic_input').empty().html(template(data));
        fillSuggestedTopic(inTopics);
        showChosenTopic(true);
    });
    showChosenTopic();
}

function resetTranslationText() {
//	$('#title_bible_text').html(property.translation);
    var versionId = app.userPreferences.version || 1;
    var version = mlConstants.bgversions[parseInt(versionId)];
    app.refPageText = {
        translation: version,
        book: property.bibleBook,
        chapter: property.bibleChapter,
        startVerse: property.verseStart,
        endVerse: property.lastVerse
    };
    $("#myImages").empty();
    $("#memLokImages").empty();

    app.selectedImage = -1;


}

function enableReferenceButtons() {
    if ($('#title_bible_text').html() === property.translation) {
        $('#bible_book').prop('disabled', true);
        $('#title_book_text').html(property.bibleBook);

    } else {
        $('#bible_book').prop('disabled', false);
    }

    if ($('#title_book_text').html() === property.bibleBook) {
        $('#bible_chapter').prop('disabled', true);
        $('#title_chapter_text').html(property.bibleChapter);
    } else {
        $('#bible_chapter').prop('disabled', false);
    }

    if ($('#title_chapter_text').html() === property.bibleChapter) {
        $('#bible_verse_start').prop('disabled', true);
        $('#contextRef').hide();

        $('#title_verse_start_text').html(property.verseStart);
    } else {
        $('#bible_verse_start').prop('disabled', false);
        $('#contextRef').show();
    }

    if ($('#title_verse_start_text').html() === property.verseStart) {
        $('#bible_verse_end').prop('disabled', true);
        $('#title_verse_end_text').html(property.lastVerse);
        $('#refSaveBtn').prop('disabled', true);
    } else {
        $('#bible_verse_end').prop('disabled', false);
        $('#refSaveBtn').prop('disabled', false);
    }
    showReferenceFields();
}

// Fills in a topic for a new card, unless the user has already picked or typed another one.
// app.suggestedTopic is null while an existing card is being edited, so its topic is kept.
function fillSuggestedTopic(topics) {
    var topic;
    if ($('#topicText').val() === app.suggestedTopic) {
        topic = suggestTopic(app.editVerse, topics);
        if (topic) {
            app.suggestedTopic = topic;
            setTopicTextValue(topic);
        }
    }
}

function setTopicTextValue(inThis) {
    $('#topicText').val(inThis);
    showChosenTopic();
}

// Marks the topic held in #topicText in the list. A topic the user typed may not be in it.
function showChosenTopic(scrollToTopic) {
    var topic = $('#topicText').val();
    var list = $('#topic_input');
    var row;

    list.find('input').each(function () {
        this.checked = this.value === topic;
        if (this.checked) {
            row = $(this).closest('.ml-topic-row')[0];
        }
    });
    $('.ml-topic-clear').toggleClass('ml-topic-clear-hidden', topic === '');
    if (scrollToTopic) {
        list.scrollTop(row ? row.offsetTop - (list.height() - row.offsetHeight) / 2 : 0);
    }
}


function deleteCurrentCard(id) {
    event.stopPropagation();
    memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    confirmVerseDelete(id);
}

function addNewCard() {
    event.stopPropagation();
    mlConsoleLog('addNewCard');
    memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    var keepInMind = addEditProperties.HTMLKeepInMind;
    var buttonList = [{
        label: addEditProperties.HTMLFutureCards,
        cssClass: 'btn-sm btn-info',
        action: function (dialogItself) {
            prepareWaitingList();
            mlShowPage('waitingList');

            dialogItself.close();
        }
    }, {
        label: addEditProperties.HTMLTopicList,
        cssClass: 'btn-sm btn-info',

        action: function (dialogItself) {
            mlShowPage('topics');
            dialogItself.close();
        }
    }, {
        label: addEditProperties.HTMLBookList,
        cssClass: 'btn-sm btn-info',

        action: function (dialogItself) {
            mlShowPage('books');
            dialogItself.close();
        }
    }, {
        label: addEditProperties.HTMLNotNow,

        cssClass: 'btn-primary btn-sm ',
        action: function (dialogItself) {
            dialogItself.close();
        }

    }
    ];
    var userMessage = addEditProperties.HTMLAddCardFromReview;
    if (!app.license || app.license === null) {
        userMessage = addEditProperties.HTMLAddCardFromReviewBasic;
        buttonList.shift();
    }
    app.userPreferences.allReviewDays = app.userPreferences.allReviewDays || [];
    if (app.userPreferences.allReviewDays.length < app.userPreferences.dailyCardsPD) {
        userMessage += keepInMind;
        BootstrapDialog.show({
            title: addVerseProperties.confirm,
            message: userMessage,

            buttons: buttonList,
            draggable: true
        });
    } else {
        BootstrapDialog.show({
            title: addVerseProperties.confirm,
            message: userMessage,

            buttons: buttonList,
            draggable: true
        });
    }

    if (app.online === true) {
//				purchaseCB();
    }
}

function setReferenceValues(verse) {
    if (verse && !verse.verseEnd) {
        verse.verseEnd = verse.verse + verse.bible_ref_id_end - verse.bible_ref_id_start;
    }

    if (verse && verse.bible_id > 0) {

        if (verse.bible_id > 0) {
            verse.version = mlConstants.bgversions[parseInt(verse.bible_id)];
        } else {
            verse.version = '';
        }
        if (verse.version !== '') {
            app.refPageText.translation = verse.version;
        }
        if (verse.book !== '') {
            app.refPageText.book = verse.book;
        }
        if (verse.chapter !== '') {
            app.refPageText.chapter = verse.chapter;
        }
        if (verse.verse !== '') {
            app.refPageText.startVerse = verse.verse;
        }
        if (verse.verseEnd !== '') {
            app.refPageText.endVerse = verse.verseEnd;
        } else {
            app.refPageText.endVerse = property.lastVerse;
        }

        $('#title_bible_text').html(app.refPageText.translation);
        $('#title_book_text').html(app.refPageText.book);
        $('#title_chapter_text').html(app.refPageText.chapter);
        $('#title_verse_start_text').html(app.refPageText.startVerse);
//		$('#title_verse_separator').html(app.refPageText.separator);
        $('#title_verse_end_text').html(app.refPageText.endVerse);

        showReferenceFields();
    }

}

function resetReferenceValues() {

    $('#title_bible_text').html(app.refPageText.translation);
    $('#title_book_text').html(app.refPageText.book);
    $('#title_chapter_text').html(app.refPageText.chapter);
    $('#title_verse_start_text').html(app.refPageText.startVerse);
//		$('#title_verse_separator').html(app.refPageText.separator);
    $('#title_verse_end_text').html(app.refPageText.endVerse);
    showReferenceFields();

}


// Number of verses in each chapter of a book
function getBookChapters(book) {
    return mlConstants.bibleVersesPerChapter[bibleBooks.en.indexOf(book)] || [];
}

function numberOptions(first, last) {
    return _.map(_.range(first, last + 1), function (number) {
        return '<option value="' + number + '">' + number + '</option>';
    }).join('');
}

// Fills a list on the Select Verse(s) page, only when its choices have changed.
function fillReferenceSelect(id, optionsHTML) {
    var select = $(id);
    if (select.data('options') !== optionsHTML) {
        select.data('options', optionsHTML);
        select.html('<option value="" disabled hidden></option>' + optionsHTML);
    }
}

function showReferenceField(id, titleId, emptyText, placeholder) {
    var value = $(titleId).html();
    var empty = value === emptyText || value === '';
    var field = $(id).closest('.ml-ref-field');
    $(id).val(empty ? '' : value);
    field.toggleClass('ml-ref-empty', empty);
    field.toggleClass('ml-ref-disabled', $(id).prop('disabled'));
    field.find('.ml-ref-placeholder').text(placeholder);
}

// Makes the lists on the Select Verse(s) page match the reference held in the title_* spans.
function showReferenceFields() {
    var chapters = getBookChapters($('#title_book_text').html());
    var verses = chapters[parseInt($('#title_chapter_text').html()) - 1] || 0;
    var firstVerse = parseInt($('#title_verse_start_text').html()) || 1;

    fillReferenceSelect('#bible_chapter', numberOptions(1, chapters.length));
    fillReferenceSelect('#bible_verse_start', numberOptions(1, verses));
    fillReferenceSelect('#bible_verse_end', numberOptions(firstVerse, Math.max(verses, firstVerse - 1)));

    showReferenceField('#bible_version', '#title_bible_text', property.translation, property.chooseValue);
    showReferenceField('#bible_book', '#title_book_text', property.bibleBook, property.chooseValue);
    showReferenceField('#bible_chapter', '#title_chapter_text', property.bibleChapter, property.chooseValue);
    showReferenceField('#bible_verse_start', '#title_verse_start_text', property.verseStart, property.chooseValue);
    showReferenceField('#bible_verse_end', '#title_verse_end_text', property.lastVerse, property.optionalValue);
}

function setupBookFilter() {
    $('#title_book_text_filter').html(property.bibleBook);

}

function setupReferencePage() {
    var bookOptions = _.map(bibleBooks.en, function (book) {
        return '<option value="' + book + '">' + book + '</option>';
    });
    var newTestament = bibleBooks.en.indexOf('Matthew');
    var bibleVersion = mlConstants.bgversions[parseInt(app.userPreferences.version)];

    fillReferenceSelect('#bible_book',
        '<optgroup label="' + property.oldTestament + '">' + bookOptions.slice(0, newTestament).join('') + '</optgroup>' +
        '<optgroup label="' + property.newTestament + '">' + bookOptions.slice(newTestament).join('') + '</optgroup>');
    $('#title_bible_text').text(bibleVersion);
    enableReferenceButtons();
    setReferenceCallbacks();
}

// Choosing a value clears the ones below it, which depend on it.
function setReferenceCallbacks() {
    function onChoose(id, titleId, clearNext) {
        $(id).off('change').on('change', function () {
            uiReferenceModified();
            $(titleId).text($(this).val());
            if (clearNext) {
                clearNext();
            }
            enableReferenceButtons();
        });
    }

    onChoose('#bible_version', '#title_bible_text');
    onChoose('#bible_book', '#title_book_text', function () {
        $('#title_chapter_text').html(property.bibleChapter);
    });
    onChoose('#bible_chapter', '#title_chapter_text', function () {
        $('#title_verse_start_text').html(property.verseStart);
    });
    onChoose('#bible_verse_start', '#title_verse_start_text', function () {
        $('#title_verse_end_text').html(property.lastVerse);
    });
    onChoose('#bible_verse_end', '#title_verse_end_text');
}


function subscriptionFeature() {
    if (!app.license) {
        subscribeAlert(property.subscriptionFeature);
        setTopicVersion(1);
    } else if (app.license.expired === true) {
        subscribeExpiredAlert(property.subscriptionFeatureExpiredForever);
        setTopicVersion(1);
    }

}

function memlokAlert(text, title) {
    title = title || 'ALERT';
    memLokErrAlert(text, title);

}

function displayNewUserHelp() {
    renderStartSteps();
    mlShowPage('newUserHelp');
}

function startupPage() {
    jsNext('welcome-user'); //todo: review
}

function setupTopicPage() {
    mlShowPage('topics');
}

function saveImage() {
    var canvas, dataURL;
    dataURL = $('#importedImage').attr('src');
    if (dataURL.length > mlConstants.maxImageSize) {
        canvas = document.getElementById("myCanvas");

        dataURL = canvas.toDataURL("image/png");
    }
    dataURL = dataURL.substring(dataURL.indexOf(',') + 1);
    memlokServer.writeImage(dataURL, 0, importImageFinish);


}

function prepareWaitingList() {
    $('.jsShowWaiting').hide();
    var waitingVerses = _.filter(allVerses, function (verse) {
        return (positionInList(app.userPreferences.waitingVerses, verse.id) > -1);
    });
    if (!waitingVerses) {
        waitingVerses = [];
    }
    if (waitingVerses.length > 0) {
        renderWaitingVerses(sortVerseList(waitingVerses));
    } else {
        $('#waitingVersesList').empty();

        $('.jsShowWaiting').show();

    }
}

function searchInput(value) {
    if (value.length > 0) {
        $('#searchButton').removeClass('button-not-selectable');
        $('#searchButton').addClass('button-selectable');
    } else {
        $('#searchButton').removeClass('button-selectable');
        $('#searchButton').addClass('button-not-selectable');

    }
}


function prepareWordSearch() {

    var wordSearchVerses = searchVersesHaveWord();
    if (wordSearchVerses === false) {
        return
    }

    $('.jsElShowWordSearch').hide();
    if (!wordSearchVerses) {
        wordSearchVerses = [];
    }
    if (wordSearchVerses.length > 0) {
        renderVerses(wordSearchVerses, 'wordSelectList');
    } else {
        $('#wordSelectList').empty().html('<span class="ml-5"> No results for this version.</span>');


        $('.jsElShowWordSearch').show();

    }
    iosDeviceFixes();
}

function createWaitingList() {
    app.userPreferences.waitingVerses = app.userPreferences.waitingVerses || [];
    app.userPreferences.waitingVerses.forEach(function (id, pos) {
        app.userPreferences.waitingVerses[pos] = parseInt(id);
    });

    writeUserProfile();

    if (!app.userPreferences.waitingVerses) {
        app.userPreferences.waitingVerses = [];
    }
    prepareWaitingList();

}

function createWordSelect() {

    prepareWordSearch();

}

function resetStockImages() {
    var imageCount = 0;
    app.images = [];
    while (imageCount < app.imageStockCount) {
        app.images[imageCount] = imageCount;
        imageCount++;
    }
    app.imageMax = app.images.length - 1;
    app.numStoredImages = app.images.length;
    app.imageList = _.clone(app.images);
}

function getUserIDandPassword() {
    app.userId = window.localStorage.getItem('userId');
    app.password = window.localStorage.getItem('password');
}


function initialPageLoad() {
    if (app.userId) {
        startupPage();
    } else {
        startLandingWelcome();
    }
}

function checkLicenseValid() {
    if (app.licensesCheckCount >= app.licenseIntervalCheck && app.online === true) {
        if (app.license && app.license.sku === 'evaluation') {
            if (app.license.expired === 'true' || app.license.expired === true) {
                $('.jsTryPremium').html(HTMLProperties.HTMLTrialExpired);
            } else {
                $('.jsTryPremium').html(HTMLProperties.HTMLTrialPremium);
            }
        }
        prepareDisplayFeatures();
        app.licensesCheckCount = 0;
    }
    app.licensesCheckCount += 1;
}

function validateVerseEntries() {

}


function formReadReference() {
    var verses, reference;

//		mlShowPage(browserHistoryBack());
    var newVerse = {};

    getReferenceFields(newVerse);
    newVerse.separator = '-'; //todo version 6 change for creating cards
    if (newVerse.separator !== '' && (newVerse.verse !== newVerse.verseEnd)) {
        verses = newVerse.verse.toString() + newVerse.separator +
            newVerse.verseEnd.toString();
    } else {
        verses = newVerse.verse.toString();
    }

    reference = newVerse.book + " " + newVerse.chapter + ":" +
        verses + ' (' + newVerse.version + ')';


    $("#addReference").html(reference);

    if (newVerse.version === 'NKJ') {
        newVerse.version = 'NKJV';
    }
    if (newVerse.version === 'NAS') {
        newVerse.version = 'NASB';
    }
    if (newVerse.version === 'KJ') {
        newVerse.version = 'KJV';
    }
    app.newVerse = _.cloneDeep(newVerse);
    return verses;
}

function getVersesFromServer(callback) {
    var bookNumber;
    var verses = formReadReference();
    bookNumber = getBookNumber(app.newVerse.book);
    memlokServer.getVerses(bookNumber, app.newVerse.chapter,
        verses, app.newVerse.version, callback);
    $('.jsElCoreSave').removeAttr('disabled');

}

function resetCreateUser() {
    document.getElementById("newUserId").value = '';
    document.getElementById("newPassword").value = '';
    document.getElementById("newPassword2").value = '';
}


function setGiftMessage() {
    if (!app.showGiftMessage) {
        $('.jsElShowGiftMessage').hide();
    } else if (app.showGiftMessage === true || app.showGiftMessage === 'true') {
        $('.jsElShowGiftMessage').show();
    } else {
        $('.jsElShowGiftMessage').hide();
    }

}

function showStartPage() {
}

function showStartLoginPage() {
    mlShowPage('review');
}


function checkVerseImage() {
    if (app.selectedImage === 0) {
        memLokErrAlert(property.choosePicture);
        return false;
    } else {
        return true;
    }
}

function setLicenseTitle() {

    var product,
        title = property.freeKJV,
        user = property.appUser,
        expired = "";
    if (app.userId) {
        $('#eval-days').hide();

        if (app.license && app.license.sku && app.products) {
            $('#upgradeBasic').hide();
            $('#isOffLineWarning').hide();
            if (app.online === true) {
                product = _.find(app.products, function (product) {
                    return product.sku === app.license.sku;
                });
                if (product) {

                    if (app.license.sku === '15120106' || app.license.sku === 'evaluation') {
                        user = "";
                        $('.jsElLicensed').hide();
                    }
                    if (app.license.expired === 'false' ||
                        app.license.expired === false) {
                        //Personal or evaluation license
                        if (app.license.sku === '15120106' || app.license.sku === 'evaluation') {
                            user = "";
                            $('.jsElLicensed').hide();
                        } else if (app.license.email === app.license.owner) {
                            user = property.appLeader;
                        }
                        title = product.title + user;
                    } else if (app.license.sku === '15120106') {
                        title = 'Single Forever Edition';
                        $('.jsElLicensed').hide();
                    } else if (app.license.expired && app.license.expired === true && app.license.sku !== 'evaluation') {
                        title = 'MemLok License - Expired';
                    }
                } else {
                    if (app.license.expired && (app.license.expired === 'true' ||
                        app.license.expired === true)) {
                        $('#upgradeBasic').show();
                    } else {
                        $('#upgradeBasic').hide();
                    }
                }
                if (app.license.email === app.license.owner) {
//		memlokServer.licenseGroup(initStudentListCB);
                }


                if (app.license.owner) {
                    if (app.license.sku === '16092101' && app.license.email === app.license.owner) {
                        title = ('Forever Edition - Leader');
                    }

                    if (app.license.sku === '16121801' && app.license.email === app.license.owner) {
                        title = ('Forever Edition 100 - Leader');
                    }

                    if (app.license.sku === '16121801' && app.license.email !== app.license.owner) {
                        title = ('Forever Edition 100 - Group User');
                    }

                    if (app.license.sku === '16092701' && app.license.email === app.license.owner) {
                        title = ('Forever Edition - Leader');
                    }

                    if (app.license.sku === '16092701' && app.license.email !== app.license.owner) {
                        title = ('Forever Edition - Group User');
                    }
                } else {
                    if ((app.license.sku === '16092701' || app.license.sku === '16121801') && app.license.email !== app.userPreferences.userId) {
                        title = ('Forever Edition - Group User');
                    }
                    if (app.license.sku === '16092701' && app.license.email === app.userPreferences.userId) {
                        title = ('Forever Edition - Leader');
                    }
                }

                if (app.license.sku === null) {
                    title = (property.freeKJV);
                    $('#upgradeBasic').show();
                    $('#upgrade').hide();
                }

                if (app.license.expired === true) {
                    $('#upgradeBasic').show();
                }

            } else {
                $('#isOffLineWarning').show();
                $('#upgradeBasic').hide();
                $('#upgrade').hide();

                title = '';
            }

            $('#aeuVersion').html('Version ' + mlConstants.mlVersion);
            $('#aeuLicense').html(title);
            $('#mlLicense').html(title);
            $('#mlVersion').html('Version ' + mlConstants.mlVersion);
            $('#user-id').html(app.userId);

        } else {
            if (app.online === false) {
                $('#isOffLineWarning').show();
                $('#upgradeBasic').hide();
            } else {
                $('#aeuVersion').html('Version ' + mlConstants.mlVersion);
                $('#aeuLicense').html(title);
                $('#mlLicense').html(title);
                $('#mlVersion').html('Version ' + mlConstants.mlVersion);
                $('#user-id').html(app.userId);
                $('#isOffLineWarning').hide();
                $('#upgradeBasic').show();
                $('.jsElLicensed').hide();
            }
        }
    }
}

function setLicenseTitlePurchase() {

    var title = 'Forever Edition - Leader';
    $('#upgradeBasic').hide();
    $('#isOffLineWarning').hide();


    $('#aeuVersion').html('Version ' + mlConstants.mlVersion);
    $('#aeuLicense').html(title);
    $('#mlLicense').html(title);
    $('#mlVersion').html('Version ' + mlConstants.mlVersion);
    $('#user-id').html(app.userId);

}

function resetBrowserHistory() {
    app.browserHistory = [];
}

function goToMain() {
    app.createdUser = "";
    resetBrowserHistory();
    gotoReviewPage();
    if (app.tryFromMain === undefined) {
//		mlShowPage('review'); //todo: review
    } else if (app.tryFromMain) {
//		mlShowPage('review'); //todo: review
    } else {
        //todo: does this work with new history
        if (app.tryFromEditCustom) {
            mlShowPage('editUserNewVerse');
        } else {
            mlShowPage('topicVerses');
        }
        app.tryFromEditCustom = false;
    }
    setLicenseTitle();
}


function syncUserInfoCB(returnObj) {
    memlokServer.syncCB(returnObj);
    mlShowPage('myReview');
}

function setupGameSession() {
    var data = {};
    data.title = HTMLProperties.HTMLGamesHeader;
    data.back = 'back';
    //data.blank ='blank';
    data.template = '#nav-header-simple-template';
    data.location = '#practiceHeader';
    renderNavHeader(data);
    iosDeviceFixes();

    data = {};
    data.title = "PHRASES";
    data.back = 'back';
    //data.blank ='blank';
    data.template = '#nav-header-simple-template';
    data.location = '#showPhrases-header';
    renderNavHeader(data);
    iosDeviceFixes();


    data = {};
    data.title = "BLANKS";
    data.back = 'back';
    //data.blank ='blank';
    data.template = '#nav-header-simple-template';
    data.location = '#fillInBlanks-header';
    renderNavHeader(data);


    event.stopPropagation();
    app.gameVerse = _.cloneDeep(app.verse);
    var number;
    if (mldisplay.reviewVerseFlow.length > 0) {
        app.gameReviewVerses = _.cloneDeep(getVerseBucketReview());
        app.verse.ID = app.verse.ID || app.verse.id;
        app.verse.ID = parseInt(app.verse.ID);
        app.gameVerse = _.cloneDeep(memlokDB.getVerseById(app.verse.ID));
        $('.jsElGamePrev').hide();
        number = getGameVersePos(app.gameVerse.id);
        ShowGameMoveArrows(number);
        renderGameResults(app.gameVerse, app.userPreferences);
        mlShowPage('practice');

        number = positionInList(app.gameReviewVerses, app.gameVerse.id) + 1;
        $('.jsElReviewVerseRef').html(generateReference(app.gameVerse));
        if (parseInt(number) < 1) {
            number = 1;
        }
        $('.jsElReviewNumber').html(number);
        renderGameImage(app.gameVerse);
    }
    iosDeviceFixes();
}

function stopEvent() {
    event.stopPropagation();
}

// Open or close a section of the side menu. The menu itself stays open.
function toggleMenuSection(heading) {
    stopEvent();
    var section = heading.getAttribute('data-section');
    app.openMenuSections = _.xor(app.openMenuSections, [section]);
    showMenuSections();
}

// The menu is rendered again with each card, so the open sections are kept in app.
function showMenuSections() {
    $('.menu-section-toggle').each(function () {
        var section = this.getAttribute('data-section');
        var isOpen = _.includes(app.openMenuSections, section);
        this.setAttribute('aria-expanded', isOpen);
        $(this).next('.menu-section').toggleClass('menu-section-open', isOpen);
    });
}

function setOffline() {
    app.online = false;
    $('.jsElOnline').hide();
    $('.jsElOffLineHeader').show();

}

function setOnline() {
    app.online = true;
    $('.jsElOnline').show();
    $('.jsElOffLineHeader').hide();
}

function jsShowSidebar(sidebarMenu) {
    document.getElementById(sidebarMenu).style.width = app.sideBarMenuWidth.toString() + "px";
    $('.jsElOnline').show();
    $('.jsElOffLineHeader').hide();
    memlokServer.isOnline(function () {
            app.sidebarMenu = sidebarMenu;
            if (app.sidebarMenu) {
                if (app.online === false) {
                    $('.jsElOnline').hide();
                    $('.jsElOffLineHeader').show();
                } else {
                    $('.jsElOnline').show();
                    $('.jsElOffLineHeader').hide();
                    if (app.syncLevel === SYNC.HIGH) {
                        userHasLicense(setLicenseTitle);
                    }
                }

                document.getElementById(sidebarMenu).style.width = app.sideBarMenuWidth.toString() + "px";
            }

        },
        function () {
            app.sidebarMenu = sidebarMenu;
            if (app.sidebarMenu) {
                if (app.online === false) {
                    $('.jsElOnline').hide();
                    $('.jsElOffLineHeader').show();
                } else {
                    $('.jsElOnline').show();
                    $('.jsElOffLineHeader').hide();
                }
                document.getElementById(sidebarMenu).style.width = "250px";
            }
        }
    );
}


function closeNav() {
    if (app.sidebarMenu) {
        document.getElementById(app.sidebarMenu).style.width = "0";
    }
}


function checkValidReviewPos() {
    if (mldisplay.reviewVerseFlowPos > mldisplay.reviewVerseFlow.length) {
        mldisplay.reviewVerseFlowPos = 0;
    }
}

function getGameVersePos(number) {
    var pos = positionInList(app.gameReviewVerses, number);
    return pos;
}

function ShowGameMoveArrows(pos) {
    $('.jsElGameNext').show();
    $('.jsElGamePrev').show();
    if (pos === 0) {
        $('.jsElGamePrev').hide();
    } else {
        if (pos === app.gameReviewVerses.length - 1) {
            $('.jsElGameNext').hide();
        }
        if (app.gameReviewVerses.length === 1) {
            $('.jsElGamePrev').hide();
            $('.jsElGameNext').hide();
        }
    }
    if (app.gameReviewVerses.length === 1) {
        $('.jsElGameNext').hide();
    }
}

function setupHelpLinks(data) {
    renderVideoLinks(data);
}

function setupReviewPage() {
    if (mldisplay.reviewVerseFlow.length > 0) {
        checkValidReviewPos();
        app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
        while (!app.verse) {

            mldisplay.reviewVerseFlowPos++;
            app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
        }
        setupVersePages(app.verse);
        renderReview();

    }
}

function hasGiftMessage() {
    memlokServer.getMessages(app.userPreferences.userId, 'gift', false, function (messages) {
        if (messages.length > 0) {
            app.showGiftMessage = true;
            app.bootstrapGiftMessage = true;
            app.messages = messages;
            renderGiftMessages();
        } else {
            app.showGiftMessage = false;
//            hasPersonalMessages();
        }
    });
}


function hasMessages() {
    memlokServer.getMessages('all', 'general', false, function (messages) {
        if (messages.length > 0) {
            app.showGeneralMessage = true;
            app.messages = messages;
//			renderGeneralMessages();
        } else {
            app.showGeneralMessage = false;
        }
    });
}

function hasPersonalMessages() {
    memlokServer.getMessages(app.userPreferences.userId, 'personal', false, function (messages) {
        if (messages.length > 0) {
            app.bootstrapPersonalMessage = true;
            app.showPersonalMessage = true;
            app.messages = messages;
            renderPersonalMessages();
        } else {
            app.showPersonalMessage = false;
        }
    });
}

function showEditImages() {
    var location = '#chosenImages';
    var source = $("#image-chosen-template").html();
    var template = Handlebars.compile(source);
    $(location).empty().html(template());
    $('.HTMLNoImageChosen').html(HTMLProperties.HTMLNoImageChosen);
    $('#firstVerseImageDiv').toggleClass('ml-image-empty', !(parseInt(app.editVerse.picture_id) > 0));
    $('#secondVerseImageDiv').toggleClass('ml-image-empty', !(parseInt(app.editVerse.secondImage) > 0));
    $('#deleteSecondImage').toggleClass('d-none', !(parseInt(app.editVerse.secondImage) > 0));
    if (app.secondVerseImage === true) {
        showSecondImage();

    } else {
        showFirstImage();
    }
}

function setupNewImages() {
    app.loadUserImages = false;
    showEditImages();
    $('#verseImage' + app.selectedImage).removeClass('imageSelect');
    app.selectedImage = -1;
    $('#myImages').empty();
    app.images = [];
    if (app.editVerse && app.editVerse.picture_id && app.verseEdit === true) {
        app.images.push(app.editVerse.picture_id);
        app.selectedImage = parseInt(app.editVerse.picture_id);

//		renderImages(0, app.images.length);
    } else {
        app.selectedImage = -1;
    }
    $('#searchText').val("");
    fitTextBox('#hintInput');

}

function getImportImage() {
    $('#savePicture').attr('disabled', 'disabled');
    var data = {};
    data.title = "IMPORT IMAGE";
    data.template = '#nav-header-simple-template';
    data.location = '#addImageHeader';
    renderNavHeader(data);
    mlShowPage('addImage');
    iosDeviceFixes();
    if (app.desktop === false) {
        navigator.camera.getPicture(function (imageURI) {
            $('#savePicture').removeAttr('disabled');
            if (app.os === 'android') {
                prepareImportedImage(imageURI);

            } else {
                prepareImportedImage('data:image/jpeg;base64,' + imageURI);
            }

        }, function (error) {
            alert(error);
            mlConsoleLog('camera failure');
        }, {
            quality: 50,
            sourceType: Camera.PictureSourceType.PHOTOLIBRARY,
            destinationType: Camera.DestinationType.DATA_URL,
            targetHeight: 1000,
            targetWidth: 800
        });
    }
}

function addImageSave() {
    saveImage();
}


function checkConnection() {
    var networkState = navigator.connection.type;

    var states = {};
    states[Connection.UNKNOWN] = 'Unknown connection';
    states[Connection.ETHERNET] = 'Ethernet connection';
    states[Connection.WIFI] = 'WiFi connection';
    states[Connection.CELL_2G] = 'Cell 2G connection';
    states[Connection.CELL_3G] = 'Cell 3G connection';
    states[Connection.CELL_4G] = 'Cell 4G connection';
    states[Connection.CELL] = 'Cell generic connection';
    states[Connection.NONE] = 'No network connection';

    alert('Connection type: ' + states[networkState]);
}

function shareWithFriends(cardId) {
    memlokServer.isOnline(function () {
            event.stopPropagation();
            if (cardId) {
                app.shareVerse = _.clone(getVerseById(cardId));
            } else {
                app.shareVerse = _.clone(app.verse);
            }
            if (app.online === true) {
                shareWithFriendsColor();
            } else {
                BootstrapDialog.alert(property.slowNetworkCommuncation);
            }
        },
        function () {
            BootstrapDialog.alert(property.slowNetworkCommuncation);
        }
    );
}

function recoverPassword(user) {

    memlokServer.recoverPassword(user, function () {
        memLokErrAlert(property.recoverPassword, 'Check your email');
    }, recoverPasswordErr);
}

function submitUserLogin() {
    var password = _.trim($("#startupPasswordField").val());
    $('#login-error').html('');
    app.userId = app.userEmail;
    app.email = app.userEmail;
    app.password = password;
    app.online = true;
    memlokServer.syncFromServer(app.userId, app.password, startupLoginSuccessCB, loginErrorHandling);
}

function showPassword() {
    var passwordField = document.getElementById("password");
    var a = $('#passwordCheck1').val();
    if (a === "") {
        $('#passwordCheck1').val('1');
        passwordField.type = "text";

    } else {
        $('#passwordCheck1').val('');
        passwordField.type = "password";
    }
}

function showPasswordAccount() {
    var passwordField1 = document.getElementById("newUserPassword1");
    var passwordField2 = document.getElementById("newUserPassword2");
    var a = $('#passwordCheck2').val();
    if (a === "") {
        $('#passwordCheck2').val('1');
        passwordField1.type = "text";
        passwordField2.type = "text";

    } else {
        $('#passwordCheck2').val('');
        passwordField1.type = "password";
        passwordField2.type = "password";
    }
}

function userLoginSubmit() {
    app.loadUserImages = true;
    app.newUserObj = {};
    app.lastVerse = false;
    app.userId = $("#userid").val().toLowerCase();
    app.password = _.trim($("#password").val());
    memlokServer.userHasLicense(function () {
            memlokServer.loginExt(app.userId, app.password, memlokServer.syncSwitchUserLoginCB, loginErrorHandling);
        },
        function () {
            memlokServer.login(app.userId, app.password, memlokServer.syncSwitchUserLoginCB, loginErrorHandling);
        },
        function () {
            memlokServer.login(app.userId, app.password, memlokServer.syncSwitchUserLoginCB, loginErrorHandling);
        });
}

function jsHistoryBackConfig(page) {
    var inVersion = app.newUserVersion;
    if (inVersion === 'KJV') {
        inVersion = 'KJ';
    }
    app.userPreferences.version = mlConstants.versions.indexOf(inVersion);
    writeUserProfile();
    if ((app.userPreferences.version !== '1' && app.userPreferences.version !== 1) || (app.userPreferences.kje === true || app.userPreferences.kje === 'true')) {
        memlokServer.createLicense('evaluation', userHasLicenseCB);
    }
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);
    mlShowPage(browserHistoryBack());
    $('#bibleVersionConfig').val(app.newUserVersion);
}

function addVerseEventHandlers(organization) {
    if (organization === 'books') {
        $(".versionSelect").unbind().bind('click', function (e) {
            function getVersioNumber(e) {
                var versionNumber, versionName;
                versionName = e.target.textContent;
                versionNumber = Number(e.target.textContent);
                if (isNaN(versionNumber)) {
                    versionName = _.trim(versionName);
                    versionNumber = mlConstants.verseVersions.indexOf(versionName);
                }
                return versionNumber;

            }

            subscriptionFeature();
//				setPref('version', Number(e.target.value));
            readBibleBookList(getSessionProp('versesSelectFuncArg'), getVersioNumber(e));
        });

    }
    if (organization === 'topics') {


        $(".versionSelect").unbind().bind('click', function (e) {
            function getVersioNumber(e) {
                var versionNumber, versionName;
                versionName = e.target.textContent;
                versionNumber = Number(e.target.textContent);
                if (isNaN(versionNumber)) {
                    versionName = _.trim(versionName);
                    versionNumber = mlConstants.verseVersions.indexOf(versionName);
                }
                return versionNumber;

            }

            subscriptionFeature();
//            readTopicList(getSessionProp('versesSelectFuncArg'), getVersioNumber(e));

        });

    }
}

function showWaitingListPage() {
    if (app.online === true) {
        if (!app.license || app.license === null) {
            subscribeAlert(property.foreverFeature);

        } else if (app.license.expired === true) {
            subscribeExpiredAlert(property.subscriptionFeatureExpiredForever);

        } else {
            createWaitingList();
            mlShowPage('waitingList');
        }
    }

}

function showWordSelectPage() {
    if (app.online === true) {
        if (!app.license || app.license === null) {
            subscribeAlert(property.foreverFeature);

        } else if (app.license.expired === true) {
            subscribeExpiredAlert(property.subscriptionFeatureExpiredForever);

        } else {
            $('.jsElShowWordSearch').hide();
            $('#wordSelectList').empty();
            let input1 = document.getElementById('containsWords');
            input1.value = '';
            highLightVersion(app.userPreferences.version);
            mlShowPage('wordSelect');
            iosDeviceFixes();
        }
    }

}

function showWelcome() {
    if (app.userPreferences.userId && app.userPreferences.userId !== null) {
        mlShowPage('welcome-user');
    }
}

function setCreateCardHeader() {

    let data = {};
    data.title = "CREATE CARD";
    data.backFunc = 'setReferenceValues(app.newVerse);';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseTextHeader';
    renderNavHeader(data);


    data = {};
    data.title = "CREATE CARD";
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseImageHeader';
    renderNavHeader(data);

    data = {};
    data.title = 'CREATE CARD';
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseReferenceHeader';
    renderNavHeader(data);

    data = {};
    data.title = 'CREATE CARD'; //'TOPIC'
    data.back = 'back';
    data.template = '#nav-header-topic-template';
    data.location = '#addNewVerseTopicHeader';
    renderNavHeader(data);

    data = {};
    data.title = "CREATE CARD";
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#previewAndSave-header';
    renderNavHeader(data);

    iosDeviceFixes();


}

function setEditCardHeader() {
    var data = {};
    data.title = "EDIT CARD";
    data.backFunc = 'setReferenceValues(app.newVerse);';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseTextHeader';
    renderNavHeader(data);


    data = {};
    data.title = "EDIT CARD";
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseImageHeader';
    renderNavHeader(data);

    data = {};
    data.title = 'EDIT CARD';
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseReferenceHeader';
    renderNavHeader(data);

    data = {};
    data.title = 'EDIT CARD'; //'TOPIC'
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVerseTopicHeader';
    renderNavHeader(data);

    data = {};
    data.title = "EDIT CARD";
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#previewAndSave-header';
    renderNavHeader(data);
    iosDeviceFixes();


}

function setCardHeader() {
    var data = {};
    data.title = "SIGN IN";
    data.back = 'back';
    data.template = '#nav-header-template';
    data.location = '#profileLoginHeader';
    renderNavHeader(data);
    setCreateCardHeader();


    data = {};
    data.title = "WORD SEARCH";
    data.back = 'back';
    data.template = '#nav-header-verse-search-template';
    data.location = '#wordSelectHeader';
    renderNavHeader(data);
    delete data.backfunc;

    data = {};
    data.title = "PREVIEW";
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addNewVersePreviewHeader';
    renderNavHeader(data);


    data = {};
    data.title = 'ADD A CARD FROM';
    data.back = 'back';
    data.template = '#nav-header-template';
    data.location = '#choose-verse-header';
    renderNavHeader(data);

    data = {};
    data.title = 'CONTACT';
    data.back = 'back';
    data.template = '#nav-header-template';
    data.location = '#contact-header';
    renderNavHeader(data);

    data = {};
    data.title = 'STORE PURCHASE';
    data.back = 'back';
    data.template = '#nav-header-template';
    data.location = '#store-purchase-header';
    renderNavHeader(data);

    data = {};
    data.template = '#contact-template';
    data.location = '.template-contact';
    renderTemplate(data);


    data = {};
    data.title = 'ADD/REMOVE USER';
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#addEditUsers-header';
    renderNavHeader(data);
    $('#aeuNotLicensed').hide();

    data = {};
    data.title = 'WAITING LIST';
    data.back = 'back';
    data.template = '#nav-header-waiting-simple-template';
    data.location = '#waitingList-header';
    renderNavHeader(data);


    data = {};
    data.title = 'END OF REVIEW';
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#finishedReviewHeader';
    renderNavHeader(data);


    data = {};
    data.title = 'REVIEW MEMLOK';
    data.back = 'back';
    data.template = '#nav-header-simple-template';
    data.location = '#appReviewHeader';
    renderNavHeader(data);

    data = {};
    data.title = "SEND PASSWORD";
    data.template = '#intro-header-template';
    data.location = '#recoverPasswordHeader';
    renderNavHeader(data);


    data = {};
    data.title = 'CHOOSE HOW';
    data.back = 'back';
    data.template = '#nav-header-template';
    data.location = '#socialSharingHeader';
    renderNavHeader(data);

    data = {};
    data.title = 'PREFERENCES';
    data.back = 'back';
    data.template = '#nav-header-template';
    data.location = '#config-header';
    renderNavHeader(data);

    iosDeviceFixes();
}

function hideFeaturesForAndroid() {
    if (app.syncLevel === SYNC.HIGH && ( app.os === 'android' || app.os === 'win')) {
        memlokServer.version(function (version) {
            if (_.includes(version.clients, buildConfig.version)) {
                $('.jsElAndroid').show();
                //             $('.jsElAndroidContext').show();
            } else {
                $('.jsElAndroid').hide();
                //             $('.jsElAndroidContext').hide();
            }
        })
    }
}

function setupDisplayForPrint() {
    if (app.os === 'ios') {
        cordova.plugins.printer.print();
    } else {
        var fileName = "myPdfFile.pdf";

        var options = {
            documentSize: 'A4',
            type: 'share'
        };
        var htmldata;
        if (app.displayList[0] !== '#') {
            htmldata = $('#' + app.displayList).html();
        } else {
            htmldata = $(app.displayList).html();
        }
        pdf.fromData(htmldata, options)
            .then((stats) => console.log('status', stats))   // ok..., ok if it was able to handle the file to the OS.
            .catch((err) => console.log(err))
    }
}

function screenCapture() {
    BootstrapDialog.show({
        title: 'IMAGE CAPTURE',
        message: 'Use this screen to do a screen capture.\n' +
            'After doing a screen capture, save the image to your photos.\n' +
            'Use the image as the background for your lock screen',
        buttons: [{
            label: 'OK',
            action: function (dialogItself) {
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false


    });

    app.gameVerse = _.cloneDeep(app.verse);
    var data = {};
    event.stopPropagation();
    renderGameImageCapture(app.gameVerse);
    mlShowPage('showScreenDump');
    data.title = 'MemLok';
    data.back = true;
    data.template = '#nav-header-simple-template';
    data.location = '#showScreenDump-header';
    renderNavHeader(data);
    showScreenCapture('screenCapture');
    iosDeviceFixes();
}

function getSoundSetting() {

   app.soundOn = JSON.parse(window.localStorage.getItem('soundOn') || true);
   if (app.soundOn === true) {
       $('.jsElSoundOn').hide();
       $('.jsElSoundOff').show();
   }else {
       $('.jsElSoundOff').hide();
       $('.jsElSoundOn').show();
   }
}

function setSoundSetting(soundSetting) {
    window.localStorage.setItem('soundOn', JSON.stringify(soundSetting));
    app.soundOn = soundSetting;
}

function setUserVersesFromLocalStorage() {
    let userImages, userVerses;
    userImages = JSON.parse(window.localStorage.getItem('userImages') || '[]');

    addUserImages(userImages);

    userVerses = JSON.parse(window.localStorage.getItem('userVerses') || '[]');

    addUserVerses(userVerses);
}

app = {
    // Application Construction
//    updateTime: true, // todo: this is test code so remove this before release
    syncLevel: SYNC.LOW, //frequencies of syncing
    note: '',
    soundOn: false,
    seldomVerseList: [],
    reviewPos: 0,
    seldomReviewPos: 0,
    importImage: false,
    forceReviewUpdate: false,
    blur: false,
    createdUser: "",
    functional: true,
    isStoreSetup: false,
    createHasLicense: false,
    verseText: "",
    showSeldom: false,
    licenseIsExpired: false,
    customCardSort: false,
    editFromReview: false,  // Custom Cards was opened from the review page
    sortBibleVerse: false,
    isBucketChoice: true,
    uiReferenceModified: false,
    editVerse: {},
    coreEdit: false,
    appleRestore: false,
    iosProduct: 'foreverOne',
    androidProduct: 'memloksingleuser',
    Keyboard: null,
    selectImageWidth: 12,
    selectImageHeight: 9,
    loadUserImages: true,
    imageSearch: 0,
    createUser: false,
    tutorial: false,
    newUserObj: {},
    intro: false,
    newUserVersion: 'KJV',
    createdNewUser: false,
    flipStatus: true,
    toldAFriend: false,
    moveSelectId: '',
    dropSelectId: '',
    helpImagePos: 0,
    displayHelpOverlay: true,
    currentPage: '',
    backState: {},
    inappTarget: '_blank',
    studentList: [],
    backbuttonEvent: true,
    licenseIntervalCheck: 1,
    licensesCheckCount: 0,
    verses: null,
    deviceReadyFinished: false,
    serverRotation: 'false',
    userId: "",
    windowFontSize: "1rem",
    free: true,
    randomList: [],
    userPreferences: {
        generalMessage: true,
        reviewVerses: [],
        waitingVerses: [],
        week: 1,
        email: null,
        rotation: true,
        prompt: false,
        dailyCardsPD: mlConstants.dailyCardsPD,
        numberOfReviewDays: mlConstants.numberOfReviewDays,
        maximumCardsPD: mlConstants.maximumCardsPD
    },
    userPreferencesInit: {
        reviewVerses: [],
        waitingVerses: [],
        week: 1,
        email: null,
        rotation: true,
        prompt: true,
        dailyCardsPD: mlConstants.dailyCardsPD,
        numberOfReviewDays: mlConstants.numberOfReviewDays,
        maximumCardsPD: mlConstants.maximumCardsPD
    },
    notificationDelay: 100,
    tellFriendDelay: 5000,
    licenseUserList: [],
    allowWaiting: true,
    mlDl: mldisplay,
    mlDb: memlokDB,
    userSession: {},
    logInc: 0,
    imageStart: 1,
    imageEnd: 100,
    imageInc: 100,
    imageStockCount: 1019,
    imageMax: 1019,
    imageDec: 99,
    timeout: 6000000,
    numStoredImages: 1019,
    selectedImage: 0,
    displayImagesForward: true,
    userImages: [],
    images: [],
    online: true,
    desktop: false,
    machineId: '',
    expiresSoon: false,
    dismissUpgrade: false,
    refPageText: {},
    products: [
        {
            "sku": "15060102",
            "url": "https://store.memlok.com/product/memlok-windows-edition",
            "os": "win",
            "title": "MemLok for Windows",
            "days": 366,
            "aweber": "Windows Customers",
            "count": 6
        },
        {
            "sku": "15060101",
            "url": "https://store.memlok.com/product/windows-mobile-family-one-year",
            "os": "multifamily",
            "title": "MemLok for Windows + Mobile App Family 1 Year Subscription",
            "days": 366,
            "count": 6
        },
        {
            "sku": "15060107",
            "url": "https://store.memlok.com/product/windows-mobile-family-one-year",
            "os": "multifamily",
            "title": "MemLok for Windows + Mobile App Family 1 Year Subscription",
            "days": 366,
            "count": 6
        },
        {
            "sku": "15110501",
            "url": "",
            "os": "multi",
            "title": "Forever Edition",
            "days": 73200,
            "count": 6
        },
        {
            "sku": "16092701",
            "url": "",
            "os": "multi",
            "title": "Forever Edition",
            "days": 73200,
            "count": 6
        },
        {
            "sku": "16121901",
            "url": "",
            "os": "multi",
            "title": "Forever Edition ",
            "days": 73200,
            "count": 6
        },
        {
            "sku": "evaluation",
            "url": "",
            "os": "multi",
            "title": "Forever Edition Trial",
            "days": 30,
            "count": 1
        },
        {
            "sku": "15060103",
            "url": " https://memlok.com/mobile-app/",
            "os": "multimobile",
            "title": "MemLok Mobile App Family - 1 Year Subscription",
            "days": 366,
            "count": 6
        },
        {
            "sku": "15060104",
            "url": "https://store.memlok.com/product/memlok-app-android-one-year",
            "os": "android",
            "title": "MemLok Mobile App for Android - 1 Year Subscription",
            "days": 366,
            "count": 6
        },
        {
            "sku": "15060105",
            "url": " https://store.memlok.com/product/memlok-app-ios-one-year",
            "os": "iOS",
            "title": "MemLok Mobile App for iOS - 1 Year Subscription",
            "days": 366,
            "count": 5
        },
        {
            "sku": "15060106",
            "os": "amazon-fireos",
            "title": "MemLok Mobile App for Kindle Fire - 1 Year Subscription",
            "url": "https://store.memlok.com/product/memlok-app-kindle-one-year",
            "days": 366,
            "count": 6
        },
        {
            "sku": "15060107",
            "url": "https://store.memlok.com/product/windows-mobile-family-one-year",
            "os": "multifamily",
            "title": "MemLok for Windows + Mobile App Family 1 Year Subscription",
            "days": 366,
            "count": 6
        },
        {
            "sku": "16092101",
            "url": " https://memlok.com/mobile-app/",
            "os": "multi",
            "title": "Forever Edition",
            "days": 36500,
            "count": 6
        },
        {
            "sku": "16062401",
            "url": " https://memlok.com/mobile-app/",
            "os": "multi",
            "title": "Forever Edition",
            "days": 36500,
            "count": 6
        },
        {
            "sku": "15120101",
            "url": " https://memlok.com/mobile-app/",
            "os": "multi",
            "title": "Forever Edition",
            "days": 366,
            "count": 5
        },
        {
            "sku": "15120102",
            "url": " https://memlok.com/mobile-app/",
            "os": "multifamily",
            "title": "Forever Edition",
            "days": 366,
            "count": 5
        },
        {
            "sku": "15120103",
            "url": " https://memlok.com/mobile-app/",
            "os": "multifamily",
            "title": "Forever Edition",
            "days": 366,
            "count": 10
        },
        {
            "sku": "15120104",
            "url": " https://memlok.com/mobile-app/",
            "os": "multifamily",
            "title": "Forever Edition",
            "dashboard": true,
            "days": 366,
            "count": 30
        },
        {
            "sku": "16121801",
            "url": " https://memlok.com/mobile-app/",
            "os": "multifamily",
            "title": "Forever Edition",
            "dashboard": true,
            "days": 366,
            "count": 100
        },
        {
            "sku": "15120105",
            "url": " https://memlok.com/mobile-app/",
            "os": "multifamily",
            "title": "Forever Edition",
            "dashboard": true,
            "days": 366,
            "count": 100
        },
        {
            "sku": "15120106",
            "current": true,
            "url": "https://store.memlok.com/product/memlok-friends-and-family-5-forever-edition",
            "os": "multi",
            "title": "Forever Edition",
            "days": 366000,
            "count": 1
        },
        {
            "sku": "15999999",
            "os": "multi",
            "title": "Forever Edition",
            "days": 4366,
            "count": 1
        },
        {
            "sku": "10000000",
            "os": "multi",
            "title": "Test License",
            "days": 5,
            "count": 1
        }
    ],
    license: {},
    startupFinished: false,
    startupFinishedExt: false,
    browserHistory: [],
    message: '',
    testAddToDate: '',
    features: [],
    newUser: false,
    bootstrapButton: null,
    bootstrapGiftMessage: true,
    bootstrapGeneralMessage: true,
    bootstrapPersonalMessage: true,
    messagesShow: true,
    lastDailyMessages: [],

    setupPush: function () {
        if (app.os === 'ios') {
            try {
                var push = PushNotification.init({
                    "android": {
                        "senderID": "163899366426"
                    },
                    "browser": {},
                    "ios": {
                        "sound": true,
                        "vibration": true,
                        "badge": true
                    },
                    "windows": {}
                });
//		alert('after init');

                push.on('registration', function (data) {

                    //			alert ('registration ' + JSON.stringify(data));
                    $.extend(data, app.device);
                    app.pushData = data;
                    memlokServer.pushId(app.pushData);

                });

                push.on('error', function (e) {
                    //alert("push error = " + e.message);
                });

                push.on('notification', function (data) {
                    //			alert ('before render = ' + JSON.stringify(data));
                    if (data.additionalData.coldstart === false) {
                        renderNotificationMessages(data);
                    }

                    app.push.finish(function () {
                        //console.log('success');
                    }, function () {
                        //console.log('error');
                    });

                });
            } catch (e) {
                console.log('push notification error = ' + e.message)
            }
        }
    },

    initialize: function () {
        this.bindEvents();
        window.addEventListener("orientationchange", function () {
            var innerHeight;
            if (app.isiPad === true) {
                iPadSetup();
            }
        });

// allow user rotate

    },
    // Bind Event Listeners
//
// Bind any events that are required on startup. Common events are:
// 'load', 'deviceready', 'offline', and 'online'.
    bindEvents: function () {
        mlConsoleLog("\n\n\n\n\n****** START DEBUG SESSION");
//		alert ('window navigator platform = ' + window.navigator.platform);
        let mac = false;
        try {
            if (buildConfig.mac === true) {
                mac = true;
            }
        } catch (e) {
            mac = false;
            buildConfig.mac = false;
        }
        if (buildConfig.desktop === true && mac === false) {
            app.desktop = true;
            app.os = 'win';
            $(window).on("load", function (e) {
                const nw = globalThis.nw;
//				onload = function() {
                nw.Window.get().show();
//				}
                app.receivedEvent();

            });
        } else {
            document.addEventListener('deviceready', this.onDeviceReady, true);
        }

    },

    onOnline: function (event) {
        app.online = true;
    },

    onOffline: function (event) {
        app.online = false;
    },


    setupStore: function (storeFront) {
        const {store, ProductType, Platform} = CdvPurchase;
        app.storeProductName = '';
        app.storePlatform = null;
        app.isStoreSetup = true;
        store.verbosity = store.DEBUG;
        try {
            if (storeFront === 'ios') {
                store.register([{
                        type: ProductType.NON_CONSUMABLE,
                        id: app.iosProduct,
                        platform: Platform.APPLE_APPSTORE
                    }]
                );
                app.storeProductName = app.iosProduct;
                app.storePlatform = Platform.APPLE_APPSTORE;
                $('.jsElForeverPrice').show();
                $('.jsElSinglePrice').hide();
            } else if (storeFront === 'android') {
                store.register([{
                        type: ProductType.NON_CONSUMABLE,
                        id: app.androidProduct,
                        platform: Platform.GOOGLE_PLAY
                    }]
                );
                app.storeProductName = app.androidProduct;
                app.storePlatform = Platform.GOOGLE_PLAY;
                $('.jsElForeverPrice').hide();
                $('.jsElSinglePrice').show();

            } else {
                store.register({
                        type: ProductType.NON_CONSUMABLE,
                        id: 'testProduct',
                        platform: Platform.TEST
                    }
                );
                app.storeProductName = 'testProduct';
                app.storePlatform = Platform.TEST;
            }

            function productOwned() {
                const {store, ProductType, Platform} = CdvPurchase;
                app.storeProduct = store.get(app.storeProductName, app.storePlatform);
                if (app.storeProduct) {
                    console.log('****productOwned app.storeProduct.owned = ' + JSON.stringify(app.storeProduct));
                }
                //               showWelcome();
            }


            //          store.when(app.storeProductName).owned(function () {productOwned();})

            store.error(function (error) {
                console.log('error: ' + error.message);
                //               showWelcome();
            });
            store.when(app.storeProductName).approved(function (product) {
                var evalMessage = prepareEvaluationText();
                var title = "PURCHASE VALIDATED";
                var message = "Please exit the app and restart so you can finish the purchase of the Forever Edition."
                app.showStoreDialog = true;
                console.log('store approval license = ' + JSON.stringify(app.license || {nolicense: 'empty'}))
                if (app.license === null) {
                    finishPurchase(product, app.storePlatform);
                } else {
                    product.finish();
                    BootstrapDialog.show({
                        title: title,
                        message: message,
                        draggable: true,
                        closable: false,
                    });
                }
            });

            store.initialize([app.storePlatform])
                .then(function () {
                    console.log("\\o/ STORE READY \\o/");
                    console.log('app store product = ' + app.storeProduct);
                    app.storeProduct = store.get(app.storeProductName, app.storePlatform);
                    if (app.storeProduct) {
                        app.storeProduct.getOffer().order();
                    }
                });

        } catch (e) {
            console.log('store setup error = ' + e.message)
        }

    },
    // Initialize plugin
    pluginInitialize: function () {
        document.getElementById('granted').onclick = app.hasPermission;
        document.getElementById('request').onclick = app.askPermission;
        document.getElementById('sched_single').onclick = app.scheduleSingle;
        document.getElementById('sched_multi').onclick = app.scheduleMultiple;
        document.getElementById('sched_delayed').onclick = app.scheduleDelayed;
        document.getElementById('sched_interval').onclick = app.scheduleInterval;
        document.getElementById('sched_actions').onclick = app.scheduleActions;
        document.getElementById('update_text').onclick = app.update;
        document.getElementById('update_interval').onclick = app.updateInterval;
        document.getElementById('clear_single').onclick = app.clearSingle;
        document.getElementById('clear_multi').onclick = app.clearMulti;
        document.getElementById('clear_all').onclick = app.clearAll;
        document.getElementById('cancel_single').onclick = app.cancelSingle;
        document.getElementById('cancel_multi').onclick = app.cancelMulti;
        document.getElementById('cancel_all').onclick = app.cancelAll;
        document.getElementById('present?').onclick = app.isPresent;
        document.getElementById('scheduled?').onclick = app.isScheduled;
        document.getElementById('triggered?').onclick = app.isTriggered;
        document.getElementById('type').onclick = app.type;
        document.getElementById('ids').onclick = app.ids;
        document.getElementById('scheduled_ids').onclick = app.scheduledIds;
        document.getElementById('triggered_ids').onclick = app.triggeredIds;
        document.getElementById('scheduled_nots').onclick = app.scheduledNots;
        document.getElementById('triggered_nots').onclick = app.triggeredNots;
        document.getElementById('notification').onclick = app.notification;
        document.getElementById('multiple_nots').onclick = app.multipleNots;
        document.getElementById('notifications').onclick = app.notifications;
        document.getElementById('defaults').onclick = app.setDefaultTitle;

        var details = cordova.plugins.notification.local.launchDetails;

        if (details) {
            //          alert('Launched by notification with ID ' + details.id);
        }
    },

    // deviceready Event Handler
//
// The scope of 'this' is the event. In order to call the 'receivedEvent'
// function, we must explicity call 'app.receivedEvent(...);'
    onDeviceReady: function () {
        var permissions;
        mlConsoleLog("\n\n\n\n\n****** START DEBUG SESSION Device Ready");
        app.receivedEvent('deviceready');
        app.showNotification = true;
//        app.pluginInitialize();
//        app.bindNotificationEvents();
        window.addEventListener("orientationchange", function () {
            iPadFix();// e.g. portrait
        });

        if (app.os === 'android') {
            //          permissions = cordova.plugins.permissions;
            //          permissions.requestPermission(permissions.WRITE_EXTERNAL_STORAGE, success, error);
            cordova.plugins.Keyboard.hide();
            function success(status) {
                if (!status.hasPermission) {
                    error();
                }
            }

            function error() {
                console.warn('File write permission is not turned on');
            }
        }
        cordova.plugins.notification.local.hasPermission(function (permission) {
            cordova.plugins.notification.local.requestPermission(function (granted) {
                    if (granted === cordova.plugins.notification.local.PERMISSION_GRANTED) {
                        app.showNotification = true;
                    } else {
                        app.showNotification = false;
                    }
                }
            );
        });
        if (app.os === 'ios' || app.os === 'android') {
            window.open = cordova.InAppBrowser.open;
        }
        if ((app.os === 'ios' || app.os === 'android') && app.isStoreSetup === false) {
            //           app.setupStore(app.os);
        }
        app.setupPush();


    },


    phase1: function () {
        memlokServer.serverPort = buildConfig.host + ':' + buildConfig.port;
        memlokServer.imageServerPort = buildConfig.imageHost + ':' + buildConfig.imagePort;
        memlokserverInitDb.serverPort = memlokServer.serverPort;
        document.addEventListener("offline", setOffline, false);
        document.addEventListener("online", setOnline, false);
        if (mobileDevice.deviceReadyFinished !== true) {
            mobileDevice.deviceReadyFinished = true;
//			alert ('set debugger');
            setDateProto();
            String.prototype.lpad = function (padString, length) {
                var str = this;
                while (str.length < length)
                    str = padString + str;
                return str;
            };
            mobileDevice.pageSetup();

//			memlokServer.getFeatures(featureCB);
            app.appTesting = true;
            app.getServerVersion = true;
            resetStockImages();
            app.imageMax = app.imageStockCount;
            app.deviceReadyFinished = true;
            app.setSpecialProfile();
            setupUpSearchArray()
            memlokServer.getTopicList(function (topicList) {
                app.userSession.topicList = topicList;
            })

            if (app.os !== 'win') {
                try {
                    var winopen = window.open;
                    window.open = cordova.InAppBrowser.open || winopen;
                    //console.log('window.open = ' + window.open);
                } catch (e) {
                    //console.log('cordova error expected');
                }
//                app.online = true;
            }

            localizeHTMLReplace(HTMLProperties);
//          mlShowPage('startup');
//			app.addEventHandlers();

            $.extend(memlokserverInitDb, memlokServer);
            memlokDB.display = mldisplay;
            products();
            setOnlineDisplay(true);
            isServerFunctional(function () {
                app.online = true;
            }, function () {
                app.online = false;
                //console.log('first online check');
                app.startupFinishedExt = true;
                app.finishInit();

            });
            //		memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
  //          $("#review-menu").menu();
  //          $.mobile.zoom.disable();
            $('.jsElNoVerseTitle').hide();
            $('[data-submenu]').submenupicker();

        }
        app.phase2();
    },

    phase2: function () {

        var userPrefBackUp = _.cloneDeep(app.userPreferences);

        var userImages, userVerses;
//		setVerseArray();

        app.license = null;
        // if (mlConstants.allVersions.length === 5) {
        // 	addBibleVersions([[esv, 'ESV'], [nkjv, 'NKJV'], [niv, 'NIV'], [kjv, 'KJV'], [nasb, 'NASB']]);
//		}

        app.messagesShow = false;
        app.userPreferences = JSON.parse(window.localStorage.getItem('userPrefs'));

//		//console.log(JSON.stringify(app.userPreferences));
        if (!app.userPreferences || app.userPreferences === null) {
            app.userPreferences = userPrefBackUp;
        }
        if (app.userPreferences.todayRotation) {
            app.currentReviewDate = app.userPreferences.todayRotation.date;
        } else {
            app.currentReviewDate = getMemLokDate();
        }
        app.license = window.localStorage.getItem('machineLicense');
        if (app.license) {
            app.license = JSON.parse(app.license);
        }
        userHasLicense();
        app.licensesCheckCount = app.licenseIntervalCheck;

        app.messagesShow = true;

        var userId;
        getUserIDandPassword();
        getReviewCardPos();
        getSeldomVerses();
        mlConsoleLog("after alert");
        app.showStoreDialog = false;
        hideFeaturesForAndroid();
        if ((app.os === 'ios' || app.os === 'android') && app.isStoreSetup === false) {
            //           app.setupStore(app.os);
        }
        /*
                if (app.os === 'ios') {
                    app.showStoreDialog = false;
                    app.setupIOSStore();
                }

                if (app.os === 'android') { //todo
                    app.showStoreDialog = false;
                    app.setupAndroidStore();
                }
        */

//		resetProfile(false);
//		if (mobileDevice.deviceReadyFinished !== true) {

//		removeLicense();
        fixUserProfile();

        app.email = app.userPreferences.email;


        userId = app.userId;
        getBooksOfBibles();
        //			$('jsPreventZoom').textinput({preventFocusZoom:true});
        if (userId) {
            memlokServer.exists(userId, function () {
                if (!app.userPreferences.verseBucket) {  // This is for the new rotation which will eventually be a service

                    setupVerseBucket(app.userPreferences);
                }
                app.getVerses();
            }, function () {
                mlShowPage('welcome');
            }, function () {
                setUserVersesFromLocalStorage();
                app.finishInit();
            });
        } else {
            app.startupFinishedExt = true;
            app.finishInit();

        }
        if (app.userPreferences.userId === null) {
            signOff();
        }

    },
    phase2reload: function () {

        var userImages, userVerses;
//		setVerseArray();

        app.messagesShow = false;

        app.messagesShow = true;

        var userId;
        getUserIDandPassword();
        mlConsoleLog("after alert");

        fixUserProfile();

        app.email = app.userPreferences.email;


        userId = app.userId;

        //			$('jsPreventZoom').textinput({preventFocusZoom:true});

        memlokServer.exists(userId, function () {
            if (!app.userPreferences.verseBucket) {  // This is for the new rotation which will eventually be a service

                setupVerseBucket(app.userPreferences);
            }
            app.getVerses();
        }, function () {
            app.finishInit();
        }, function () {

            userImages = JSON.parse(window.localStorage.getItem('userImages') || '[]');

            addUserImages(userImages);

            userVerses = JSON.parse(window.localStorage.getItem('userVerses') || '[]');

            addUserVerses(userVerses);
            app.finishInit();
        });
    },
// Update DOM on a Received Event
    receivedEvent: function () {
        // Android draws the app between the status bar and the navigation bar,
        // but its WebView still reports those bars as safe-area insets, which
        // doubles the space above the headers. memlok.css drops them for .ml-android.
        if (window.cordova && cordova.platformId === 'android') {
            document.documentElement.classList.add('ml-android');
        }
        // The Android sharing plugin (community-cordova-plugin-social-sharing)
        // registers itself as window.SocialSharingPlugin; the app calls
        // window.plugins.socialsharing, as the iOS plugin provides.
        if (window.SocialSharingPlugin && !(window.plugins && window.plugins.socialsharing)) {
            window.plugins = window.plugins || {};
            window.plugins.socialsharing = window.SocialSharingPlugin;
        }
// todo: review this code
        window.addEventListener("orientationchange", function () {
            if (app.os === 'ios') {
                if (app.device.model.search('iPhone10') >= 0) {
                    if (
                        screen.orientation.type === 'landscape-primary') {
                        $("body").removeClass("notch");
                    } else {
                        $("body").addClass("notch");
                    } // e.g. portrait
                }
            } else {
                $("body").removeClass("notch");
            }
        });
        this.phase1();
    },

    getVerses: function (callback) {
        if (!callback) {
            callback = initialSetup;
        }
        var userId, userPassword, showNewFeatures;

        userId = app.userId;
        userPassword = app.password;
        if (userId && userPassword) {

            memlokServer.getUserVerses(userId, userPassword, callback, initialSetup);
        } else {
            initialSetup();
        }

    },

    finishInit: function () {
//        addNLTexplainations(); added in constants no need to retrieve from the server
        getSoundSetting();
    //    setupChooseTopicPage();
        if (app.startupFinishedExt === false) return;
        $('.jsElHtmlVersionShort').html(property.appVersion + buildConfig.version.substring(0, 3));
        $('.jsElHtmlVersion').html(property.appVersion + buildConfig.version);
        $('.jsElHtmlVersionDate').html(buildConfig.date);
        mlConstants.mlVersion = buildConfig.version;
        $('#mltVersion').html('Version ' + mlConstants.mlVersion);

        setupUpSearchArray();
        if (app.userId) {
            app.userPreferences.todayRotation = app.userPreferences.todayRotation || createTodayRotations();
        }
        app.userPreferences.userNotes = app.userPreferences.userNotes || [];
        if (app.userPreferences.reviewVerses && app.userPreferences.reviewVerses.length > 0) {
            if (typeof app.userPreferences.reviewVerses === 'string') {
                if (app.userPreferences.reviewVerses === 'none') {
                    app.userPreferences.reviewVerses = [];
                } else {
                    app.userPreferences.reviewVerses = app.userPreferences.reviewVerses.split(",");

                }
            }


            if (typeof app.userPreferences.waitingVerses === 'string') {
                app.userPreferences.waitingVerses = app.userPreferences.waitingVerses.split(",");
            }
            if (!app.userPreferences.waitingVerses) {
                app.userPreferences.waitingVerses = [];
            }
            mlConsoleLog('original verseList = ' + app.userPreferences.reviewVerses);
            // not used in v8 or later
            app.userPreferences.reviewVerses = _.filter(app.userPreferences.reviewVerses, function (verseId) {
                return allVerses [sortedVerses[verseId]];
            });
            if (!app.show) {
                app.show = true;
            }
            mlConsoleLog('filtered verseList = ' + app.userPreferences.reviewVerses);
            setupReviewFlow(setupVerseListForReview());
            if (mldisplay.reviewVerseFlow.length > 0) {
                app.verse = getVerseById(mldisplay.reviewVerseFlow[0].id);
                setupVersePagesExt(app.verse, true);
            }
        }

        app.userPreferences.waitingVerses = _.uniq(app.userPreferences.waitingVerses || []);

        allVerses.forEach(function (doc, pos) {
            if (doc.id) {
                doc.id = parseInt(doc.id);
                doc.ID = doc.id;
            } else if (doc.ID) {
                doc.id = doc.ID;
            }
        });
        writeUserProfile();
        app.setLoginWelcome();
        app.addEventHandlers();
        if ((!app.verse || app.verse === null) && app.userPreferences && app.userPreferences.todayRotation && app.userPreferences.todayRotation.verses) {
            app.verse = app.userPreferences.todayRotation.verses[0];
        }

        createBookList(mlConstants.booksOfBible);
//        memlokDB.getTopics();
        renderHelpSection(helpSections);
//		fixUserProfile();
        setFormPlaceHolders();

//		app.license = getDeviceLicense() || setAppLicense();

        userHasLicense();
        if (app.desktop === true || app.os === 'mac os x' || buildConfig.mac === true) {
            $('.jsApp').remove();
        } else {
            $('.jsDesktop').remove();
        }
        $('#newUserHelpBack').hide();

        app.finishInitFinal();

        setLicenseTitle();
        if (!app.license || app.license === null || app.license.expired === true) {
            mlConsoleLog('not licensed');
        }
        memlokServer.helpLinks(setupHelpLinks);
//		hasGiftMessage();
//        hasPersonalMessages();
        if (app.os === 'ios') {
            $('.jsElApple').show();
        } else {
            $('.jsElApple').hide();
        }
        iPadFix();
    },

    loginInit: function () {
        setupUpSearchArray();
//		app.userPreferences.todayRotation = getTodayVerses(app.userPreferences);
        app.userPreferences.userNotes = app.userPreferences.userNotes || [];

        app.userPreferences.waitingVerses = _.uniq(app.userPreferences.waitingVerses || []);

        allVerses.forEach(function (doc, pos) {
            if (doc.id) {
                doc.id = parseInt(doc.id);
                doc.ID = doc.id;
            } else if (doc.ID) {
                doc.id = doc.ID;
            }
        });
        writeUserProfile();

        createBookList(mlConstants.booksOfBible);
        memlokServer.getTopics(function (topics) {
            app.userSession.allTopics = _.cloneDeep(topics);
            createTopicList(topics);
        })
        renderHelpSection(helpSections);
//		fixUserProfile();
        setFormPlaceHolders();

        setLicenseTitle();
        if (!app.license || app.license === null || app.license.expired === true) {
            mlConsoleLog('not licensed');
        }

        if (app.os === 'ios') {
            $('.jsElApple').show();
        } else {
            $('.jsElApple').hide();
        }
    },

    finishInitFinal: function () {

        //set section headers
        setCardHeader();

        //		setLicenseTitle();
        initialPageLoad();
//		var reference = document.querySelector('.my-button');
//		var popper = document.querySelector('.my-popper');
//		var popperInstance = new Popper(reference, popper, {
        // popper options here
//		});

//		displayNewUserHelp()
        renderFooters();
        renderPracticeFooter();
        renderReviewFooters();
        renderStartupFooters();
        informAssignedVerses();
        app.flipStatus = true;
        $('#personalNoteForm').addClass('collapse');
        $('#upgrade').hide();
        $('#upgradeTrial').hide();
        getMemorizeTimeStored();
        if (app.os === 'android' || app.os === 'ios') {
            app.keyboard = cordova.plugins.Keyboard;
        }
        memlokServer.getFeatures(latestBuild);
        renderUpdates();
        showNewUserFeatures();
        iosDeviceFixes();
        memlokServer.getImages();
    },

    setLoginWelcome: function () {
        if (app.userPreferences.userId) {
            setHomeHeading();
            //	prefetchImage(MYREVIEWLIST[0]);
        } else {
            $('#welcometext').html(property.headingWelcome);
        }

    },

    setSpecialProfile: function () {
        if (!window.localStorage.getItem('userId') || window.localStorage.getItem('userId').length <= 0) {
            resetProfile(true);
        }
    },

    resetNewCardSaveButtons: function () {
        $('#save-new-verse-btn').attr('disabled', 'disabled');
        $('#save-new-verse-review-btn').attr('disabled', 'disabled');
        $('#save-new-verse-queue-btn').attr('disabled', 'disabled');
    },

    addEventHandlers: function () {
        var backPage;


        $(document).on('focus', '.timepicker', function () {
            $(this).timepicker();
        });

        if (app.backbuttonEvent) {
            document.addEventListener("backbutton", function (event) {
                event.stopPropagation();


                /*if (app.currentPage === 'review') {
					BootstrapDialog.confirm({
						title: property.exitSessionTitle,
						message: property.exitSessionQuestion,
						btnCancelLabel: property.cancel,
						btnOKLabel: property.tell,

						callback: function (result) {
							if (result) {

								navigator.app.exitApp();
							} else {

							}
						},
						draggable: true
					});

				} else {
					backPage = androidBrowserHistoryBack();
					if (backPage === 'review') {
						displayVersePicture();
					} else {
						mlShowPage(backPage);
					}
				}*/

            }, false);
        }
        addImageCardEvents();
        addTextCardEvents();
        registerMySharedHandleBars();
        $('.HTMLFeatures').unbind().bind('click', function (event) {
            openHelpOverlay();
        });

        $('.jsCloseSidebar').unbind().bind('click', function (event) {
            if (document.getElementById("elSidenav")) {
                document.getElementById("elSidenav").style.width = "0";
            }
            if (document.getElementById("welcomeSidenav")) {
                document.getElementById("welcomeSidenav").style.width = "0";
            }
        });

        $('#myNav').unbind().bind('click', function (event) {
            showHelpOverlay();
        });
        jsSaveVerse();

        $('.showHelp').unbind().bind('click', function (event) {
            $('.review-button-popup').dropdown("toggle");
            //mlShowPage('help');
            var url = 'https://www.memlok.com/support';

            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });
            return false;
        });

        $('.jsShowSeldomVerses').unbind().bind('click', function () {
            showSeldomVerses();
        });


        $('.jsTipsCreatingPics').unbind().bind('click', function (event) {
            //mlShowPage('help');
            var url = 'https://www.memlok.com/custom-card-images';

            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });
            return false;
        });

        $('.jsShowVideos').unbind().bind('click', function (event) {
            $('.review-button-popup').dropdown("toggle");
            //mlShowPage('help');
            var url = "http://www.memlok.com/support/videos";
            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });
            return false;
        });

        $('.jsPrintWaiting').unbind().bind('click', function (event) {
//print webview
            var verseList = [];
            app.verseList.forEach(function (verse) {
                verseList.push(verse.id);
            });
            memlokServer.composePage(verseList)

        });

        $('.jsPrint').unbind().bind('click', function (event) {
//print webview
//            renderVerses(app.verseList, app.displayList, true);
            var verseList = [];
            app.verseList.forEach(function (verse) {
                verseList.push(verse.id);
            });
            memlokServer.composePage(verseList)

        });
        $('.jsPrintReviewList').unbind().bind('click', function (event) {
            var verses = [];
            var reference;
            var tabs = '';
            var tabNumber = 0;
            var refLength;
            var verseText = 'Reference \t\t\t Review \n';
            createVerseData(verses)
            _.forEach(verses, function (verse) {
                tabs = '';
                reference = generateReference(verse);
                refLength = reference.length;
                tabNumber = 3 - refLength / 8;
                while (tabNumber > 0) {
                    tabNumber--;
                    tabs = tabs + '\t';
                }
                if (refLength % 8 > 0) {
                    tabs = tabs + '\t';
                }
                verseText = verseText + reference + tabs + verse.howOften + '\n';
            })
            cordova.plugins.printer.print(verseText)
        });
        $('.jsQuestion').unbind().bind('click', function (event) {
            app.tutorial = true;
            showTutorial();
        });

        $('.showNews').unbind().bind('click', function (event) {
            //mlShowPage('help');
            var url = 'https://www.memlok.com/news';
            $('.review-button-popup').dropdown("toggle");
            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });

            return false;

        });
        $('.showDevotional').unbind().bind('click', function (event) {
            //mlShowPage('help');
            var url = 'https://my.bible.com/search/plans?q=MemLok';
            $('.review-button-popup').dropdown("toggle");
            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });

            return false;

        });

        $('.jsGroupHelp').unbind().bind('click', function (event) {
            //mlShowPage('help');
            var url = 'https://www.memlok.com/catalog/forever-edition-group-100';
            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });

            return false;

        });


        $('#renderImage').unbind().bind('click', function () {
            sendSocialMedia(app.shareVerse.base64Image, 'review');
        });

        $(".jsReturnToReview").unbind().bind('click', function () {
            event.stopPropagation();
            $('.shareWithFriends .ui-link .ui-btn').removeClass("ui-btn-down-c");
            redisplayCardPage();
        });
        //the following function is not used
        $(".jsStartupLoginContinue").unbind().bind('click', function () {
            var email = _.trim($("#startupEmail").val().toLowerCase());
            var email2 = _.trim($("#startupEmail2").val().toLowerCase());

            if (!validator.isEmail(email)) {
                memlokAlert(property.emailNotValid);
            } else if (!validator.isEmail(email2)) {
                memlokAlert(property.emailsDonotMatchLogin);
            } else if (email !== email2) {
                memlokAlert(property.emailsDonotMatch);
            } else {
                app.userEmail = email;
                memlokServer.exists(app.userEmail, loginUserExitsCB, loginUserNotExistCB, appOffLineCB);
            }

        });

        $(".jsCreateUser").unbind().bind('click', function () {
            var password1 = _.trim($("#startupPasswordField1").val());
            var password2 = _.trim($("#startupPasswordField2").val());
            var firstName = _.trim($("#startupFirstNameField").val());

            if (!validator.isLength(password1, 6)) {
                memlokAlert(property.passNotLongEnough);
            } else if (!validator.isLength(password2, 6)) {
                memlokAlert(property.passwordNotCorrect);
            } else if (password1 !== password2) {
                memlokAlert(property.passwordsDonotMatch);
            } else if (!validator.isLength(firstName, 1)) {
                memlokAlert(property.firstNameNeeded);
            } else {
                app.createdNewUser = true;
                app.userId = app.userEmail;
                app.email = app.userEmail;
                app.password = password1;
                app.userPreferences.userId = app.userEmail;
                app.userPreferences.firstName = firstName;
                app.userPreferences.password = password1;
                app.userPreferences.email = app.userEmail;
                memlokServer.createUser(app.userPreferences, createUserSuccessCB, loginErrorHandling);
                $('#newUserHelpBack').show();
            }

        });

        $('#verseInput').unbind().bind('input', fitVerseText);

        $('#hintInput, #versePrompt').unbind().bind('input', function () {
            fitTextBox(this);
        });

        // Not unbind(): customizejquery.js closes the keyboard on Enter
        $('#verseSearchText').off('keydown').on('keydown', function (event) {
            if (event.key === 'Enter') {
                getMemLokImages();
            }
        });

        $('.jsCheckVerseText').unbind().bind('click', function () {
            app.editVerse.scripture = $('#verseInput').val();
            setupChooseTopicPage();
            mlShowPage('addNewVerseTopic');


        });

        $('.jsResetVerseText').unbind().bind('click', function () {
            $('#verseInput').val(app.previewText);
            fitVerseText();
            mlShowPage(browserHistoryBack());

        });
        $('.jsSyncUserToCloud').unbind().bind('click', function (event) {
            memlokServer.syncFromServer(app.userPreferences.userId, app.userPreferences.password, startupLoginSuccessCB, loginErrorHandling);
        });

        $('.jsShowGeneralMessage').unbind().bind('click', function (event) {
            closeNav();
            memlokServer.getLastdailymessages(displayGeneralMessageMenu);
        });


        $('.jsShareWithFriends').unbind().bind('click', function () {
            shareWithFriends();
        });


        $('.jsDeleteVerse').unbind().bind('click', function () {
            deleteCurrentCard();
        });

        $('.jsCheckVerseReference').unbind().bind('click', function () {
            event.stopPropagation();
            if (app.uiReferenceModified === true) {
                getVersesFromServer(updateVerse);
            } else {
                formReadReference();
                updateVerse(app.editVerse.scripture);
            }
        });

        function getStartCard () {
            let historyLength = app.browserHistory.length;
            let pos = historyLength - 1;
            while (pos > 0) {
                if (app.browserHistory[pos] === app.startPointCardCreate) {
                    break;
                }
                app.browserHistory.pop();
                pos -= 1;
            }
            if (pos >= 0) {
                app.startPointCardCreate = _.last(app.browserHistory);
            }


        }

        $('.jsCancelNewcard').unbind().bind('click', function () {
            event.stopPropagation();
            app.startPointCardCreate = app.startPointCardCreate || "welcome-user"
            getStartCard();
            mlShowPage(app.startPointCardCreate);
        });

        $('.jsCancelNewcardBegin').unbind().bind('click', function () {
            event.stopPropagation();
            mlShowPage(browserHistoryBack());
        });

        $('.jsTopics').unbind().bind('click', function () {
            var data = {};
            data.title = 'BIBLE TOPICS';
            data.back = 'back';
            data.template = '#nav-header-template';
            data.location = '#topicsHeader';
            renderNavHeader(data);
            memlokDB.getTopics();
            event.stopPropagation();
            if (app.online === true) {
                if (app.syncLevel === SYNC.HIGH) {
                    purchaseCB();
                }
            }
            closeNav();
            mlShowPage('topics');
            iosDeviceFixes();
        });

        $('.jsBooks').unbind().bind('click', function () {
            var data = {};
            data.title = 'BIBLE VERSES';
            data.back = 'back';
            data.template = '#nav-header-template';
            data.location = '#booksHeader';
            renderNavHeader(data);
            event.stopPropagation();
            if (app.online === true) {
                if (app.syncLevel === SYNC.HIGH) {
                    purchaseCB();
                }
            }
            closeNav();
            mlShowPage('books');
            iosDeviceFixes();
        });

        $('.jsTellAFriend').unbind().bind('click', function () {
            event.stopPropagation();
            tellAFriendMenu();
        });

        $('#timePicker').unbind().bind('change', function () {
            event.stopPropagation();
            $('.ui-timepicker-wrapper').hide();

            getMemorizeTime();
        });
        $('.ui-timepicker-wrapper').unbind().bind('click', function () {
            event.stopPropagation();
            $('.ui-timepicker-wrapper').hide();
        });
        $('.jsAddImage').unbind().bind('click', function () {
            addImageSave();
        });

        $('.jsGetImage').unbind().bind('click', function () {
            getImportImage();
        });

        $('#topicText').unbind().bind('input', function () {
            showChosenTopic();
        }).bind('keydown', function (event) {
            if (event.key === 'Enter') {
                this.blur();
            }
        });

        $('#topic_input').unbind().bind('change', function (event) {
            setTopicTextValue(event.target.value);
        });

        $('.ml-topic-clear').unbind().bind('click', function () {
            setTopicTextValue('');
            $('#topicText').focus();
        });

        $('.jsCheckTopic').unbind().bind('click', function () {
            var newVerse = {};
//			getVerseFromEntry(newVerse);
            newVerse.topic = $('#topicText').val();
            app.userPreferences.lastTopic = newVerse.topic;
            if (newVerse.topic.length === 0) {
                memLokErrAlert(property.topicFilled);

            } else {
                //	mlShowPage('addNewVerseReference');
                app.editVerse.topic = newVerse.topic;
                app.secondVerseImage = false;
                setupNewImages();
                $('#versePrompt').val(app.editVerse.scripture.split(' ').slice(0, 9).toString().replace(/,/ig, " "))
                fitTextBox('#versePrompt');

                mlShowPage('addNewVerseImage');
                showFirstImage();
            }
        });

        $('body').keypress(function (event) {
            if (event.ctrlKey === true) {
                if (event.charCode === 31) {
                    decreaseFont(0.1);
                }
                if (event.charCode === 61) {
                    increaseFont(0.1);
                }
            }
        });

        $('.jsSetFontSize').unbind().bind('click', function () {
            BootstrapDialog.show({
                title: 'Customize View',
                size: BootstrapDialog.SIZE_LARGE,
                message: 'Make your text larger or smaller',
                buttons: [{
                    label: '+ Verse',

                    action: fontZoomIn
                }, {
                    label: '- Verse',

                    action: fontZoomOut
                }, {
                    label: '+ Header',
                    action: headerFontZoomIn,

                }, {
                    label: '- Header',

                    action: headerFontZoomOut
                }, {
                    label: 'Close',
                    action: function (dialogItself) {
                        dialogItself.close();
                    }
                }]
            });

            setTimeout(function () {
                $('.modal-backdrop.in').css('opacity', '0.3');
                $('.modal-dialog').addClass('place-dialog');

            }, 1000);

        });

        function fontZoomIn() {
            increaseFont(0.1, 'content');
        }

        function fontZoomOut() {
            decreaseFont(0.1, 'content');
        }

        $('.jsZoomIn').unbind().bind('click', function () {
            fontZoomIn();
        });

        $('.jsZoomOut').unbind().bind('click', function () {
            fontZoomOut();
        });

        function headerFontZoomIn() {
            increaseFont(0.1, 'header');
        }

        function headerFontZoomOut() {
            decreaseFont(0.1, 'header');
        }


        $('#savePicture').unbind().bind('click', function () {
            $('#savePicture').attr('disabled', 'disabled');
            saveImage();
        });

        $('#getPicture').unbind().bind('click', function () {
            //           alert('get picture');
            navigator.camera.getPicture(function (imageURI) {
                $('#savePicture').removeAttr('disabled');
                prepareImportedImage('data:image/jpeg;base64,' + imageURI);
            }, function (error) {
                alert(error);
                mlConsoleLog('camera failure');
            }, {
                quality: 50,
                sourceType: Camera.PictureSourceType.PHOTOLIBRARY,
                destinationType: Camera.DestinationType.DATA_URL,
                targetHeight: 1000,
                targetWidth: 800
            });
        });

        $('.jsSaveVerseEdit').unbind().bind('click', function () {
            if (app.editFromReview === true) {
                // Custom Cards was opened from a review (daily or seldom): go back to the
                // same verse, after the save so the card shows the change.
                memlokServer.editVerse(app.editVerse, function () {
                    app.editFromReview = false;
                    mlShowPage('review');
                });
                memlokServer.verseAction(app.editVerse, 'update');
                return;
            }
            mlShowPage(browserHistoryBack());
            memlokServer.editVerse(app.editVerse);
            memlokServer.verseAction(app.editVerse, 'update');
            mlShowPage('welcome-user');
        });

        $('.jsSaveVerseReview').unbind().bind('click', function () {
            memlokServer.addVerse(app.editVerse, saveToReviewCB);
            memlokServer.verseAction(app.editVerse, 'add');
            app.resetNewCardSaveButtons();
//			mlShowPage('main');
        });


        $('.jsResetVerseCreate').unbind().bind('click', function () {
            resetEditVerseForm();
//		mlShowPage('main');
        });

        $('.jsSaveVerseWaiting').unbind().bind('click', function () {
            memlokServer.addVerse(app.editVerse, saveToWaitingCB);
            memlokServer.verseAction(app.editVerse, 'add');
            app.resetNewCardSaveButtons();
//			mlShowPage('main');
        });

        function updateAllVerses(verse, returnObject) {
            verse._id = verse._id || returnObject._id;
            var pos = _.findIndex(allVerses, function (o) {
                return o.id === verse.id;
            });
            userVerses.push(verse);
            allVerses[pos] = _.cloneDeep(verse);
            memlokDB.getTopics();
        }

        $('.jsSaveVerseCoreUpdate').unbind().bind('click', function () {

            memlokServer.addReplaceUserCoreVerse(
                function (returnObject, verse) {
                    verse.userModified = true;
                    updateAllVerses(verse, returnObject);
                    getStartCard();
                    displayCurrentListAfterEdit();
                    mlShowPage(app.startPointCardCreate);
                });
            memlokServer.verseAction(app.editVerse, 'update');
        });

        $('.jsSaveReviewVerseCoreUpdate').unbind().bind('click', function () {
            memlokServer.addReplaceUserCoreVerse(
                function (returnObject, verse) {
                    updateAllVerses(verse, returnObject);
                    addingCardToMemoryList(verse.id);
                });
            app.resetNewCardSaveButtons();
            memlokServer.verseAction(app.editVerse, 'updateCore');
        });


        $('.jsUpdateContent').unbind().bind('click', function () {
            getVersesFromServer(updateVerse);
        });


        $('#reviewButton').unbind().bind('click', function () {
            setupReviewPage();
        });

        $('#cancelSave').unbind().bind('click', function () {
            mlShowPage('review');
        });

        $(".jsLoginUserButton").unbind().bind('click', function (event) {
            event.stopPropagation();
            $('#password').val("");
            $('#userid').val("");
            mlShowPage('profileLogin');
            closeNav();
            app.createdUser = "";
        });

        $("#submitLogin").unbind().bind('click', function () {
            userLoginSubmit();
        });


        $(".jsSubmitLogin").unbind().bind('click', function () {
            submitUserLogin();
        });


        $(".navReviewPage").unbind().bind('click', function () {
            event.stopPropagation();
            if (!app.userPreferences.userId) {
                $('#password').val("");
                $('#userid').val("");
                mlShowPage('profileLogin');
                return;
            }
            checkValidReviewPos();
            app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
            setupVersePages(app.verse);
            mlShowPage('review');
        });


        $(".topicPage").unbind().bind('click', function () {
            event.stopPropagation();
            if (!app.userPreferences.userId) {
                $('#password').val("");
                $('#userid').val("");
                mlShowPage('profileLogin');
                return;
            }
            memlokServer.syncFromServer(app.userPreferences.userId, app.userPreferences.password, memlokServer.needtoMakePurchase, loginErrorHandling, true);
            memlokServer.pushId(app.pushData);

        });

        $(".homePage").unbind().bind('click', function () {
            event.stopPropagation();
            if (!app.userPreferences.userId) {
                $('#password').val("");
                $('#userid').val("");
                mlShowPage('profileLogin');
                return;
            }
            showStartPage();

        });

        $(".jsGoToPractice").unbind().bind('click', function () {
            var number = 0;
            if (mldisplay.reviewVerseFlow.length > 0) {
                app.gameVerse = _.cloneDeep(app.verse);
                renderGameResults(app.gameVerse, app.userPreferences);
                setupGameSession();
                app.gameVerse.id = app.gameVerse.id || app.gameVerse.ID;
                number = getGameVersePos(app.gameVerse.id);
                ShowGameMoveArrows(number);
                renderGameResults(app.gameVerse, app.userPreferences);
                mlShowPage('practice');
            }
        });

        $(".jsGoToPracticeFromMain").unbind().bind('click', function () {
            app.gameVerse = _.cloneDeep(app.verse);
            renderGameResults(app.gameVerse, app.userPreferences);
//			resetContentTopMargin();
            setupGameSession();
        });

        function displayGameDashboard(number) {
            var verseId = app.gameReviewVerses[number];
            app.gameVerse = memlokDB.getVerseById(verseId);
            ShowGameMoveArrows(number);
            $('.jsElReviewVerseRef').html(generateReference(app.gameVerse));
            number = parseInt(number);
            if (number < 0) {
                number = 0;
            }
            $('.jsElReviewNumber').html(number + 1);
            renderGameImage(app.gameVerse);
            renderGameResults(app.gameVerse, app.userPreferences);
            mlShowPage('practice');
        }

        $(".jsNextVerse").unbind().bind('click', function () {

            var number = 0;
            var verseId = 0;
            app.gameVerse.id = app.gameVerse.id || app.gameVerse.ID;
            number = getGameVersePos(app.gameVerse.id);
            if (number < app.gameReviewVerses.length) {
                number++;
                displayGameDashboard(number);
            }
        });


        $(".jsPrevVerse").unbind().bind('click', function () {

            var number = 0;
            app.gameVerse.id = app.gameVerse.id || app.gameVerse.ID;
            var pos = getGameVersePos(app.gameVerse.id);

            number = pos - 1;
            if (number >= 0) {
                displayGameDashboard(number);
            }

        });


        $(".jsGoToGames").unbind().bind('click', function () {
            setupGameSession();
        });


        $("#increaseFont").unbind().bind('click', function () {
            increaseFont();

        });

        $("#decreaseFont").unbind().bind('click', function () {
            decreaseFont();

        });


        $('.jsMyReviewVerses').unbind().bind('click', function () {
            updateCardDeck();
        });

        $('.jsWaitingList').unbind().bind('click', function () {
            memlokServer.syncFromServer(app.userPreferences.userId, app.userPreferences.password,
                function (returnObject) {
                    app.userPreferences = returnObject.prefs;
                    informAssignedVerses();
                    showWaitingListPage();},
                loginErrorHandling, true);
        });

        $('.jsWordSelect').unbind().bind('click', function () {
            app.displayBibleVersion = null;
            showWordSelectPage();

        });


        $('.displayImages').unbind().bind('click', function () {
            setImageIndexes('next');
            renderImages(app.imageStart, app.imageEnd);
        });

        $('#newImageBtn').unbind().bind('click', function () {
            //setupNewImages();
            //mlShowPage('addNewVerseImage');
            setupNewImages();
            mlShowPage('addNewVerseImage');
            BootstrapDialog.alert(HTMLProperties.HTMLHelpImages);
        });

        $('.jsUsingMultiple').unbind().bind('click', function () {

            BootstrapDialog.alert(property.usingMultiple);
        });

        $('.jsDisplayNewImages').unbind().bind('click', function () {
            $('#newImageContent').empty();
            $('#canvasContainer').empty();
            viewUserImages();
            mlShowPage(browserHistoryBack());
            mlLoading('show');
        });

        $('.jsHistoryBack').unbind().bind('click', function () {
            event.stopPropagation();
            mlShowPage(browserHistoryBack());
            revertFromTopicHeader();
        });

        $('.jsHistoryBackConfig').unbind().bind('click', function () {
            event.stopPropagation();
            jsHistoryBackConfig();
        });

        function tutorialBack() {
            $('.tutorial-closebtn').hide();
            $('#gotIt').hide();
            $('#leaveTutorial').hide();
            mlShowPage(browserHistoryBack());
        }

        $('.jsHistoryBackTutorial').unbind().bind('click', function () {
            tutorialBack();
        });

        $('.jsHistoryBackReview').unbind().bind('click', function () {
            firstVerse();
            mlShowPage(browserHistoryBack());
        });


        $('.jsReferenceCancel').unbind().bind('click', function () {
            if (app.verseEdit !== true) {
                resetReferenceValues();
                resetTranslationText();

            }
            mlShowPage(browserHistoryBack());
        });


        $(".jsOpenCommunity").unbind().bind('click', function () {
            try {
                $('#group-popup').popup('close');
                $('#group-button-popup').popup('close');
            } catch (e) {

            }

            var url = 'http://www.memlok.com/community/';

            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

            ref.addEventListener('exit', function () {
                StatusBar.hide();
                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });

            return false;

        });

        $(".jsJoinChallenge").unbind().bind('click', function () {

            var url = 'https://www.memlokcommunity.com/joingroup/' + app.userPreferences.userId;

            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');
            try {
                $('#group-popup').popup('close');
                $('#group-button-popup').popup('close');
            } catch (e) {

            }

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });

            return false;

        });

        $(".jsCreateGroup").unbind().bind('click', function () {
            memlokServer.communityaccess({userId: app.userPreferences.userId, action: 'createGroup'});

            var url = 'http://www.memlokcommunity.com/joingroup/' + app.userPreferences.userId;

            var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');
            try {
                $('#group-popup').popup('close');
                $('#group-button-popup').popup('close');
            } catch (e) {

            }

            ref.addEventListener('exit', function () {
                StatusBar.hide();

                setTimeout(function () {
                    if (app.os !== 'ios') {
                        StatusBar.show();
                    }
                }, 1000);
            });

            return false;

        });


        $('.jsOneImage').unbind().bind('click', function () {
            setPictureChoice('false');
            displayCurrentList();
            $('.jsElManyImages').show();
            $('.jsElOneImage').hide();
        });

        $('.jsManyImages').unbind().bind('click', function () {
            setPictureChoice('true');
            displayCurrentList();
            $('.jsElManyImages').hide();
            $('.jsElOneImage').show();
        });

        $("#timePicker").on("keydown", function (e) {
            e.preventDefault();
        });

        $('.jsHistoryBackGame').unbind().bind('click', function () {
            resetGameMonitor();
            mlShowPage(browserHistoryBack());
        });
        /*
				app.verseTextSlider = new Slider('#verseTextSize', {
					formatter: function(value) {
						return 'Current value: ' + value;
					}
				});
				app.headerTextSlider = new Slider('#headerTextSize', {
					formatter: function(value) {
						return 'Current value: ' + value;
					}
				});
		*/

        $('.jsHistoryBackTimeGames').unbind().bind('click', function () {
            resetGameMonitor();
            renderGameResults(app.gameVerse, app.userPreferences);
            mlShowPage(browserHistoryBack());
        });

        $('.jsReview').unbind().bind('click', function () {
            showDashboard();
            displayReviewProgress();
            mlShowPage('myReview');
        });


        $('.jsAddCard').unbind().bind('click', function () {
            addNewCard();
        });

        $('.displayPrevImages').unbind().bind('click', function () {
            if (app.images.length > app.imageInc) {
                displayPrevImages();
            }
        });

        $('.jsCheckedPurchased').unbind().bind('click', function () {
            prepareDisplayFeatures();
        });

        function resetEditVerseForm() {
            var data = {};
            data.title = 'CREATE CARD';
            data.back = 'back';
            data.template = '#nav-header-template';
            data.location = '#addNewVerseHome-header';
            renderNavHeader(data);
            app.secondVerseImage = false;
            app.firstVerseImage = true;
            app.importImage = false;
            app.editVerse = {};
            resetVerseEditForm();
            app.verseEdit = false; //todo: change in index.html
            $('.jsElSaveVerseEdit').hide();
            app.resetNewCardSaveButtons();
            renderPreviewVerse();
            $('.jsElShowCoreEdit').hide();
            resetImagePage();
//			mlShowPage('addNewVerseHome');
            $('#newReferenceBtn').attr('disabled', 'disabled');
            $('#newEditTextBtn').attr('disabled', 'disabled');
            $('#newImageBtn').attr('disabled', 'disabled');
//			$('.jsElSaveButtons').hide();
            $('.jsElCreateCardHeader').show();
            $('.jsElEditCardHeader').hide();
            $('#previewVerse').empty();
        }

        $('.jsAddNewUserVerse').unbind().bind('click', function () {
            if (checkOnlineStatus() === false) {
                offLineDialog();
                return;
            }
            $('.jsElSaveVerseNew').show();
            resetEditVerseForm();
        });

        $('.jsClearLastRef').unbind().bind('click', function () {
            enableReferenceButtons();
        });
        $('.jsEditUserNewVerse').unbind().bind('click', function () {
            if (!app.license || app.license === null) {
                subscribeAlert(property.foreverFeature);

            } else if (app.license.expired === true) {
                subscribeExpiredAlert(property.subscriptionFeatureExpiredForever);

            } else {
                setEditCardHeader();
                setupBookFilter();
                app.secondVerseImage = false;
                app.firstVerseImage = true;
                var data = {};
                data.title = 'CUSTOM CARDS';
                data.back = 'back';
                data.template = '#nav-header-simple-template';
                data.location = '#editUserNewVerse-header';
                renderNavHeader(data);
                if (checkOnlineStatus() === false) {
                    offLineDialog();
                    return;
                }
                app.verseEdit = true;
                app.editFromReview = app.currentPage === 'review';
                $('.jsElSaveVerseEdit').show();
                $('.jsElSaveVerseNew').hide();
                $('.jsElShowCoreEdit').hide();
                $('.jsElCreateCardHeader').hide();
                $('.jsElEditCardHeader').show();

                setupEditPage();

            }
        });

        $('.jsShowGiftCards').unbind().bind('click', function () {
            var data = {};
            data.title = 'GIFT CARDS';
            data.back = 'back';
            data.template = '#nav-header-simple-template';
            data.location = '#editUserNewVerse-header';
            renderNavHeader(data);

            if (checkOnlineStatus() === false) {
                offLineDialog();
                return;
            }
            app.verseEdit = false;
            $('.jsElSaveVerseEdit').hide();
            $('.jsElSaveVerseNew').hide();
            $('.jsElShowCoreEdit').hide();
            memlokServer.getUserVerses(app.userPreferences.userId, app.userPreferences.password,
                function () {
                    setupGiftCardPage();
                    mlShowPage('editUserNewVerse');
                },
                function (xhr, ajaxOptions, thrownError) {
                    memLokErrAlert(property.serverError);
                });

        });

        $('.jsReviewVerse').unbind().bind('click', function () {
            showVerseReview();
        });

        $('#memlok-images').off('shown.bs.collapse').on('shown.bs.collapse', function () {
            scrollBelowHeader('#showMemLokImages');
        }).off('show.bs.collapse hidden.bs.collapse').on('show.bs.collapse hidden.bs.collapse', function (event) {
            $('.ml-image-page').toggleClass('ml-image-page-scroll', event.type === 'show');
        });

        $('.jsViewUserImages').unbind().bind('click', function () {
            app.online = true;
            app.loadUserImages = true;
            viewUserImages(true);

        });


        $('.jsGoOnline').unbind().bind('click', function () {
            app.online = true;
            $(".jsElOffline").hide();
            $('.jsElOnline').show();
            userHasLicenseSelectVersion();
            hasMessages();
        });

        $('.jsNewUser').unbind().bind('click', function () {
            clearCreateUserFields();
            mlShowPage('profileCreate');
        });


        $(".profileDisplay").unbind().bind('click', function () {
            resetCreateUser();
            mlShowPage('profileCreate');
        });

        $(".jsOverviewDisplay").unbind().bind('click', function () {
            stopEvent();
            var data = {};
            data.title = 'ABOUT';
            data.back = 'back';
            data.template = '#nav-header-template';
            data.location = '#overview-header';
            renderNavHeader(data);
            renderNewFeatures();
            //		$('#licenseTitle').html(app.userPreferences.userId);
            mlShowPage('overview');
        });

        $(".jsPolicyDisplay").unbind().bind('click', function () {
            closeNav();
            stopEvent();
            var privacyMessage = 'Privacy matters, but it can be confusing. This page explains our approach to privacy on our website(s) and how it affects you.\n' +
                '\n' +
                'Short version\n' +
                '--If you have contacted, subscribed, registered, downloaded, or purchased products or content from us, you have given us explicit consent to collect certain personal information about you.\n' +
                '--We collect anonymous statistics about your visit, like which of our pages you viewed.\n' +
                '--Some 3rd parties like Facebook and Twitter may know you visited this website, if you use their services. We can’t control them, but we don\'t believe this knowledge poses any threat to you.\n' +
                '--If you subscribe to receive any of our content we take great care to keep your information safe and we’ll never share it with others without your express permission.\n' +
                '--We never share your data with 3rd parties except to help us deliver our own services.\n' +
                '\n' +
                'These are just the key points. If you need detail, keep reading.\n' +
                '\n' +
                '\n' +
                'Explicit consent\n' +
                '​If you request information from our website, contact our support representatives, download our mobile app, or engage in any transactions with us, you may be added as a subscriber to our mailing list, and therefore we need to process your personal data. So if you do any of those things, those actions mean you’re giving us your unambiguous, affirmative, and explicit consent to collect and process your personal information.\n' +
                '\n' +
                'The processing of your personal data, such as your name, address, e-mail address, telephone number, or any other personally identifiable information will always be compliance with the U.S. Controlling the Assault of Non-Solicited Pornography And Marketing (CAN-SPAM) Act of 2003 and the EU General Data Protection Regulation (GDPR).\n' +
                '\n' +
                'Measuring our visitors\n' +
                'We measure visitors to our website using Google Analytics. This records what pages you view within our site, how you arrived at our site and some basic information about your computer. All of that information is anonymous –so we don’t know who you are; just that somebody visited our site.\n' +
                '\n' +
                'The information we collect from analytics helps us understand what parts of our sites are doing well, how people arrive at our site and so on. Like most websites, we use this information to make our website better.\n' +
                '\n' +
                'You can learn more about Google Analytics here.\n' +
                '\n' +
                'Facebook, Twitter and other social networks\n' +
                'These services provide social buttons and similar features which we use on our website –such as the Like and Tweet buttons.\n' +
                '\n' +
                'To do so we embed code that they provide and we do not control ourselves. To function their buttons generally know if you’re logged in; for example, Facebook uses this to say x number of your friends like this. We do not have any access to that information, nor can we control how those networks use it.\n' +
                '\n' +
                'Social networks therefore could know that you’re viewing this website, if you use their services (that isn’t to say they do, but their policies may change). As our website is remarkably inoffensive we imagine this is not a concern for most users.\n' +
                '\n' +
                'If you sign up for a service\n' +
                'When you sign up for any of our services – paid or otherwise – we will record specific personal information about you, such as your name and email address.\n' +
                '\n' +
                'We will also collect and store information about your use of our services so as to improve them. For example, we keep a log of what features are being used at any time.\n' +
                '\n' +
                'We also log account and transaction history for accounting purposes, and to monitor our business activities.\n' +
                '\n' +
                'Cookie Policy\n' +
                '\n' +
                'This site uses cookies – small text files that are placed on your machine to help the site provide a better user experience. In general, cookies are used to retain user preferences, store information for things like shopping carts, and provide anonymized tracking data to third party applications like Google Analytics. As a rule, cookies will make your browsing experience better. However, you may prefer to disable cookies on this site and on others. The most effective way to do this is to disable cookies in your browser. We suggest consulting the Help section of your browser or taking a look at the About Cookies website which offers guidance for all modern browsers\n' +
                '\n' +
                '\n' +
                'Emails\n' +
                'We may send you email notifications regarding our service (such as invoices) or which you have specifically requested (such as newsletters, mobile app, or specific content). This may only be received by you if (1) the email address you provided is valid, and (2) you have provided affirmative consent to receive the information from us by clicking or tapping a button to subscribe or download the content.\n' +
                '\n' +
                'We will never provide your personal information or email address to any third parties except where they are specifically employed to help deliver our own services, as detailed above.\n' +
                '\n' +
                'You have the ability to opt out and unsubscribe to any of this communication at any time.\n' +
                '\n' +
                'Security\n' +
                'We take many precautions to prevent the loss, misuse or alteration of your personal information. These precautions include:\n' +
                '\n' +
                '--Use of SSL encryption for sensitive data\n' +
                '--Hardware stored in secured data centers behind firewalls\n' +
                '--All access to information restricted by password and/or secure key\n' +
                '--Restrictions to what information can be accessed via any location\n' +
                '\n' +
                'While we take great care to ensure your personal information remains protected and confidential, we cannot guarantee the security of data sent over the Internet.\n' +
                '\n' +
                'Of course you’re still responsible for keeping your password and user details confidential. And, nobody here will ever ask you for your password, so please don\'t trust anybody asking you for it.\n' +
                '\n' +
                'Updates to this policy\n' +
                'We may update this terms of service and privacy policy from time-to-time, particularly as technology changes. You can always check this page for the latest version. We may also notify you of changes to our privacy policy by email.\n' +
                '\n' +
                'Any questions?\n' +
                'If you have any questions about this privacy policy or your personal data, please write to us by email to contactus@memlok.com.\n' +
                '\n' +
                'We also reserve the right to make changes to this policy. But any changes to this policy will be posted here.'
            BootstrapDialog.show({
                title: 'Privacy Policy',
                message: privacyMessage,
                draggable: true,
                closable: true,
                buttons: [{
                    label: 'OK',
                    cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                    action: function (dialogItself) {
                        dialogItself.close();
                    }
                }]
            });

        });

        $(".jsUpdateUser").unbind().bind('click', function () {
            var data = {};
            data.title = 'ACCOUNT';
            data.back = 'back';
            data.template = '#nav-header-template';
            data.location = '#updateUser-header';
            renderNavHeader(data);
            if (checkOnlineStatus() === false) {
                offLineDialog();
                return;
            }
            mlShowPage('updateUser');
            iosDeviceFixes();
        });

        $('.jsMultiAddUsers').unbind().bind('click', function () {
            addMultUsersToList();
            event.stopPropagation();
        });

        $('.toMainButton').unbind().bind('click', function () {
            if (app.worker === false) {
                checkLicenseValid();
            }
            if (app.userPreferences.userId) {
//				mlShowPage('main');
                mlShowPage('review');
            } else {
                mlShowPage('startupLogin');
            }
        });

        $(".jsVersePracticePhrases").unbind().bind('click', function () {
            var data = {};
            event.stopPropagation();
            renderGameResults(app.gameVerse, app.userPreferences);
            mlShowPage('showPhrases');
            $('.jsElShowPhrases').show();
            $('.jsElShowWords').hide();
            data.title = 'PHRASES';
            data.back = true;
            data.template = '#nav-header-simple-template';
            data.location = '#showPhrases-header';
            renderNavHeader(data);
            showVolume();
            showScreen('phrases');
            iosDeviceFixes();
        });

        $(".jsVerseScreenDump").unbind().bind('click', function () {
            screenCapture();
        });

        $(".jsVersePracticeWords").unbind().bind('click', function () {
            var data = {};
            event.stopPropagation();
            renderGameResults(app.gameVerse, app.userPreferences);
            mlShowPage('showPhrases');
            $('.jsElShowPhrases').hide();
            $('.jsElShowWords').show();
            data.title = 'WORDS';
            data.back = true;
            data.template = '#nav-header-simple-template';
            data.location = '#showPhrases-header';
            renderNavHeader(data);
            showVolume();
            showShow('words');
            iosDeviceFixes();
        });
        $('#payment-form').submit(function (event) {
            var $form = $(this);
            // Disable the submit button to prevent repeated clicks
            $form.find('button').prop('disabled', true);
            Stripe.card.createToken($form, stripeResponseHandler);
            // Prevent the form from submitting with the default action
            return false;
        });


        $('.jsSetEditOnline').unbind().bind('click', function () {
            memlokServer.exists(app.userPreferences.userId);
        });

        $('.jsSetRegisteredContent').unbind().bind('click', function () {
            if (app.free) {
                hideLicensedMaterial(true);
            } else {
                var deviceLicense = app.license;
                if (deviceLicense) {
                    hideLicensedMaterial(deviceLicense.expired);
                }
            }
        });

        $("#showId").unbind().bind('click', function () {
            showPhrase();
        });

        $('.jsFillInBlanks1').unbind().bind('click', function () {
            var data = {};

            clearInterval(GGlobalTimer);
            if (isFreeApp()) {
                subscriptionFeature();
                return;
            }

            renderGames(app.gameVerse, {
                gameName: GGameName.gameTwo,
                instructions: property.gameMediumInstructions,
                title: HTMLProperties.HTMLLevel2FillGame
            });
            data.title = HTMLGameResults.HTMLfillInBlankLine;
            data.back = true;
            data.template = '#nav-header-simple-template';
            data.location = '#games-header';
            renderNavHeader(data);
            showVolume();
            iosDeviceFixes();

        });

        $('.jsFillInBlanks0').unbind().bind('click', function () {
            var data = {};
            clearInterval(GGlobalTimer);
            if (isFreeApp()) {
                subscriptionFeature();
                return;
            }
            renderGames(app.gameVerse, {
                gameName: GGameName.gameOne,
                firstCharacter: true,
                instructions: property.gameEasyInstructions,
                title: HTMLProperties.HTMLLevel1FillGame
            });
            data.title = HTMLGameResults.HTMLfillInBlankFirst;
            data.back = true;
            data.template = '#nav-header-simple-template';
            data.location = '#games-header';
            renderNavHeader(data);
            showVolume();
            iosDeviceFixes();
        });

        $('.jsFillInBlanks3').unbind().bind('click', function () {
            var data = {};
            clearInterval(GGlobalTimer);
            if (isFreeApp()) {
                subscriptionFeature();
                return;
            }

            renderGames(app.gameVerse, {
                gameName: GGameName.gameThree,
                hard: true,
                instructions: property.gameHardInstructions,
                title: HTMLProperties.HTMLLevel3FillGame
            });
            data.title = HTMLGameResults.HTMLfillInBlankHard;
            data.back = true;
            data.template = '#nav-header-simple-template';
            data.location = '#games-header';
            renderNavHeader(data);
            showVolume();
            iosDeviceFixes();
        });

        $('.jsGameProgress').unbind().bind('click', function () {
            if (isFreeApp()) {
                subscriptionFeature();
                return;
            }
            renderGameResults(app.gameVerse, app.userPreferences);

        });

        $('.jsPrintDashboard').unbind().bind('click', function () {
            if (isFreeApp()) {
                subscriptionFeature();
                return;
            }
            var output = $('#myDashboard').html();

        });

        $("#hideId").unbind().bind('click', function () {
            hidePhrase();
        });

        $("#hideIdAll").unbind().bind('click', function () {
            hideAllPhrases();
        });

        $("#showOrderId").unbind().bind('click', function () {
            showOrder();
        });

        $("#showBlanksId").unbind().bind('click', function () {
            if (isFreeApp()) {
                subscriptionFeature();
                return;
            }
            mlShowPage('fillInBlanks');
            showBlanks();
            showVolume();

        });

        $(".jsVersionPref").unbind().bind('click', function (e) {
            if (isFreeApp()) {
                subscriptionFeature();
                $('input:radio[name=bible-version]')[2].checked = true;
                return;
            }
            var bibleVersion;
            bibleVersion = Number(e.target.value);
            setPref('version', bibleVersion);
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
            $('input:radio[name=bible-version]')[bibleVersion - 1].checked = true;

        });

        $(".jsPreference").unbind().bind('click', function () {
            setupGoConfig();
        });

        $(".jsManSaysPref").unbind().bind('click', function (e) {
            var manSaysShow;
            manSaysShow = e.target.value;
            setPref('manSaysShow', manSaysShow);
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
        });

        $(".jsRotationPref").unbind().bind('click', function (e) {
            var rotation;
            rotation = e.target.value;
            setPref('rotation', rotation);
            writeUserProfile();
            removeTodayDate();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
            setupReviewFlow();
            app.verse = memlokDB.getVerseById(app.userPreferences.todayRotation.verses[0]);
            mldisplay.reviewVerseFlowPos = 0;
            setupReviewPage();
        });

        $(".jsPromptPref").unbind().bind('click', function (e) {
            var prompt;
            prompt = e.target.value;
            setPref('prompt', prompt);
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, function (rObj) {
                syncFromServerCB(rObj);
                mlShowPage('config');
            });
        });

        function setPictureChoice(picture) {
            setPref('useNewPics', picture);
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, function (rObj) {
                syncFromServerCB(rObj);
            });
        }


        $(".jsPicturePref").unbind().bind('click', function (e) {
            var picture;
            picture = e.target.value;
            setPictureChoice(picture);
            mlShowPage('config');
        });

        $('.jsGoToMain').unbind().bind('click', function () {
            //checkLicenseValid();
            event.stopPropagation();
//			getServerVersion();
            goToMain();
        });

        $('.jsRenderReview').unbind().bind('click', function () {
            //checkLicenseValid();
            event.stopPropagation();
//			getServerVersion();
            goToMain();
        });

        $(".jsTopicsPref").unbind().bind('click', function (e) {
            var topicReviewShow;
            topicReviewShow = e.target.value;
            setPref('topicReviewShow', topicReviewShow);
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
        });

        $(".jsOnlinePref").unbind().bind('click', function (e) {
            app.online = true;
            var value = $('#offlineConfig').val();
            if (value == 'ONLINE') {
                app.online = false;
                $('#offlineConfig').val('OFFLINE');
            } else {
                app.online = true;
                $('#offlineConfig').val('ONLINE');
            }

        });

        $(".jsNewsletterPref").unbind().bind('click', function (e) {
            delete app.userPreferences.newsletter;
            if (e.target.value == 'false') {
                app.userPreferences.newsletter = false;
                memlokServer.verseAction(app.verse, 'unsubscribe');
                memlokServer.unsubscribeNewsletter(app.userPreferences.userId);
            } else {
                app.userPreferences.newsletter = true;
                memlokServer.verseAction(app.verse, 'subscribe');
                memlokServer.subscribeNewsletter(app.userPreferences.userId);
            }
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
        });

        $(".jsGeneralMessagePref").unbind().bind('click', function (e) {
            delete app.userPreferences.generalMessage;
            if (e.target.value == 'false') {
                app.userPreferences.generalMessage = false;
                memlokServer.verseAction(app.verse, 'hideGeneralMessage');
            } else {
                app.userPreferences.generalMessage = true;
                memlokServer.verseAction(app.verse, 'showGeneralMessage');
            }
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
        });

        $(".jsServerRotationPref").unbind().bind('click', function (e) {
            delete app.userPreferences.serverRotation;
            if (e.target.value == 'false') {
                app.userPreferences.serverRotation = false;
                app.serverRotation = 'false';
            } else {
                app.userPreferences.serverRotation = true;
                app.serverRotation = 'true';
            }
            writeUserProfile();
            memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
        });

        $(".jsUserManagement").unbind().bind('click', function (e) {
            document.getElementById("oldPassword").value = '';
            document.getElementById("newUpdatePassword").value = '';
            document.getElementById("newUpdatePassword2").value = '';
            document.getElementById("newEmail").value = '';

        });

        $('.jsEditUserLicenses').unbind().bind('click', function () {
            event.stopPropagation();
            memlokServer.isOnline(function () {
                    memlokServer.licenseGroup(getLicenseUsersCB, true);
                },
                function () {
                    BootstrapDialog.alert(property.slowNetworkCommuncation);
                }
            );

        });


        $('.jsMultiAddRemoveUsers').unbind().bind('click', function (event) {
            event.stopPropagation();
            renderAddRemoveUser();
            $('.jsElCreateUserInstructions').hide();
            mlShowPage('multiAddEditUsers');

        });


        $(".jsRecoverPassword").unbind().bind('click', function () {
            var user = _.trim($("#useridRecovery").val().toLowerCase());
            recoverPassword(user);

        });

        function userHasLicenseCB() {
            memlokServer.userHasLicense(activateAccount);
        }

        $(".jsRecoverPasswordWrapper").unbind().bind('click', function () {
            var user = _.trim($("#userid").val().toLowerCase());
            app.userId = user;
            memlokServer.validateUser(user, recoverPassword, userHasLicenseCB)


        });


        $(".jsRecoverLoginPassword").unbind().bind('click', function () {
            var user = app.userEmail;

            memlokServer.recoverPassword(user, function () {
                memLokErrAlert(property.recoverPassword);
            }, recoverPasswordErr);

        });

        function sendWelcomeToUsers(user, userName, friendFristName) {
            app.licenseUserList.forEach(function (doc) {
                memlokServer.sendWelcomeEmail(user, userName, doc.userId);
            });
            memlokAlert(property.usersEmailsSent);
        }

        $(".jsSendLicenseEmail").unbind().bind('click', function () {
            var user = app.userPreferences.email;
            var friendFirstName = $('#usersFirstName').val();
            var userName = app.userPreferences.firstName || 'Your Friend';
            if (app.licenseUserList.length === 0) {
                memlokServer.licenseGroup(function (users) {
                    app.licenseUserList = _.cloneDeep(users);
                    sendWelcomeToUsers(user, userName, friendFirstName);
                });
            } else {
                sendWelcomeToUsers(user, userName, friendFirstName);
            }

        });


        $("#makeUser").unbind().bind('click', function (event) {
            event.stopPropagation();
            var pass1, pass2, userId;
            pass1 = _.trim($("#newPassword").val());
            pass2 = _.trim($("#newPassword2").val());
            userId = _.trim($("#newUserId").val());
            var prefs = {};
            if (!validator.isEmail(userId)) {
                memlokAlert(property.userNameEmailAddress);
                event.stopPropagation();
                return;
            }
            if (pass1 != pass2) {
                memLokErrAlert(property.passwordsDonotMatch);
                event.stopPropagation();
                return;

            }
            if (!validator.isLength(pass1, 6)) {
                memlokAlert(property.passNotLongEnough);
                event.stopPropagation();
                return;
            }
            if (!validator.isLength(userId, 6)) {
                memlokAlert(property.userIdNotLongEnough);
                event.stopPropagation();
                return;
            }

            $("#noMatchPassword").addClass("clear");
            prefs.userId = userId.toLowerCase();
            prefs.password = pass1;
            prefs.email = prefs.userId;
            memlokServer.exists(prefs.userId, function () {
                    memlokAlert(userId + ' ' + property.userExists);
                },
                function () {
                    memlokServer.createUser(prefs, function (returnObj) {
                        var message = property.userCreated + userId;
                        memlokServer.licenseGroup(function (users) {
                            var pos;
                            manageLicenseList(users);
                            clearCreateUserFields();
                            if (users.length < parseInt(app.license.liccount - 1)) {
                                pos = _.findIndex(app.licenseUserList, function (o) {
                                    return o.userId === prefs.userId;
                                });
                                if (pos < 0) {
                                    memlokServer.addTolicenseGroup(userId, function () {
                                        memlokServer.licenseGroup(function (users) {
                                            manageLicenseList(users);
                                            setAddUserItems();
                                            displayAddRemove();
                                            prepareMainPage();
                                            mlShowPage('addEditUsers');
                                            memlokAlert(userId + ' ' + property.userCreatedAndAdded);
                                        });

                                    });
                                }
                            } else {
                                mlShowPage('addEditUsers');
                                memLokErrAlert(userId + ' ' + property.noLiscenseAvailable);
                            }

                            mlShowPage('addEditUsers');
                            memLokErrAlert(userId + ' ' + property.noLiscenseAvailable);

                        });
                    });
                }
            );
            event.stopPropagation();
        });

        $('#tutorialCarousel').on('slide.bs.carousel', function (event) {
            event.stopPropagation();
            if (event.to === 12 && app.tutorial === true) {
                $('#carousel-control-next').hide();
                $('#carousel-control-next-final').show();
            } else {
                $('#carousel-control-next').show();
                $('#carousel-control-next-final').hide();
            }
            if (event.to === 12 && app.tutorial === false) {
                jsNext('introPrefs-2');
            } else if (event.to === 13 && app.tutorial === true) {
                tutorialBack();
                //               mlShowPage(app.tutorialReturnPage);
                //               $('.tutorial-closebtn').hide();
                //               $('#gotIt').hide();
            } else {
                $('#gotIt').hide();
                $('#leaveTutorial').hide();
                if (app.tutorial === true) {
                    $('.tutorial-closebtn').show();
                }

            }
        });

        $(".jsUpdateUserSubmit").unbind().bind('click', function () {
            var newPassword, newPassword2, userId, password, email;
            event.stopPropagation();
            newPassword = _.trim($("#newUpdatePassword").val());
            newPassword2 = _.trim($("#newUpdatePassword2").val());

            password = $("#oldPassword").val();
            if (_.trim(password).length === 0) {
                password = $("#userPassword").val();
            }

            if (newPassword.length > 0) {
                if (!validator.isLength(newPassword, 6)) {
                    memlokAlert(property.passNotLongEnough);
                    return;
                }

                if (newPassword != newPassword2) {
                    memlokAlert(property.noMatchUpdatePassword);
                    return;

                }
            }

            if (newPassword.length === 0) newPassword = app.userPreferences.password;
            $("#noMatchPassword").addClass("clear");
            userId = app.userPreferences.userId;
            email = _.trim($("#newEmail").val());
            if (email.length === 0) {
                email = app.userPreferences.email;
            } else {
                if (!validator.isEmail(email)) {
                    memlokAlert(property.recoveryEmailNotValid);
                    event.stopPropagation();
                    return;
                }
            }

            memlokServer.updateUser(userId, password, newPassword, email, updateSuccessCB, updateErrorCB);

        });
    }
};


function setupInitialTutorial() {
    app.tutorial = false;
    $('.tutorial-closebtn').hide();
}

function recoverPasswordErr(user) {
    memlokServer.userHasLicense(function (user) {
            activateAccount($('#userid').val(), $('#password').val());
        },
        function () {
            memLokErrAlert(property.userIdDoesNotExist)
        }
    )
}

function setUpdateFields() {
    $('#userToUpdate').html(app.userPreferences.userId);
    $('#newEmail').val(app.userPreferences.email);

}

function fitVerseText() {
    fitTextBox('#verseInput');
}

// Copies the text to its box (.ml-verse-field), which memlok.css grows to fit it.
function fitTextBox(selector) {
    var input = $(selector);
    input.parent().attr('data-text', input.val() || input.attr('placeholder'));
}

function updateVerse(text) {
    $('#verseInput').val(text);
    fitVerseText();
    app.previewText = text;
//	renderPreviewVerse();
    mlShowPage('addNewVerseText');
}


function updateSuccessCB(returnObj) {
    setUserInfo(returnObj);
    clearUpdateFields();
    memLokErrAlert(property.updateSuccess);
//	$("#updateSuccess").removeClass("clear");
//	mlShowPage('main');
}

function updateErrorCB(error) {
    memLokErrAlert(error, 'udateUser');
}

function clearUpdateFields() {
    $('#newEmail').val("");
    $('#newUpdatePassword').val("");
    $('#newUpdatePassword2').val("");
    $('#oldPassword').val("");
}

function clearLoginFields() {
    $('#userid').val("");
    $('#password').val("");
}

function clearCreateUserFields() {
    $('#newUserId').val("");
    $('#newPassword').val("");
    $('#newPassword2').val("");
    $('#email').val("");

}
