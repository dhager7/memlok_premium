/**
 * Created by delmarhager on 4/18/15.
 */
function prepareMainPage() {

    $('#upgrade').hide();
    app.online = app.online || true;
    if (app.online === false) {
        $(".jsElOffline").hide();
        $(".jsElOffLineBtn").show();
        $('.jsElOnline').show();
        $('.template-purchase').empty();
    } else {
        // $(".jsElOffline").show();
        // $('.jsElOnline').hide();
        // $('.jsElOffLineBtn').hide();
        //setOnlineDisplay(app.online);
        freeVersion();
    }

    if (app.license && (app.license.expired === true || app.license.expired === 'true')) {
        $('.jsElLicensed').hide();


    }
}

function removePurchaseGui() {
    hideLicensedMaterial(false);
//	removePurchaseSection();
    $('#purchaseBox').addClass('information');
    if (app.license && app.license.sku != 'evaluation') {
        $('.jsElTryPremium').hide();
    } else {
        $('.jsElTryPremium').show();
        $('#purchaseBox').removeClass('information');

    }


    $('.jsFree').hide();
    prepareMainPage();
}


function prepareDisplayFeatures() {
//	handleLicenseDisplay();
}

function usesNewPictures() {
    var searchString;
    app.userPreferences.images = app.userPreferences.images || [];
    var foundVerse = app.userPreferences.images.indexOf(app.verse.id);
    if (foundVerse < 0) {
        searchString = app.verse.id.toString() || app.verse.ID.toString();
        foundVerse = app.userPreferences.images.indexOf(searchString);
    }
    if (foundVerse >= 0) {
        foundVerse = app.verse.id || app.verse.ID;
    } else {
        foundVerse = -1;
    }
    return foundVerse;
}


function setNewFeaturesState() {
    window.localStorage.setItem('newFeatureShown' + buildConfig.version, true);
}

function getNewFeaturesState() {

    return window.localStorage.getItem('newFeatureShown' + buildConfig.version);
}


function mlShowPage(name, transition) {
    closeNav();
    mobileDevice.pageSetup();
    if (name === "") {
        return;
    }
//	memlokServer.action ({action: 'pageselect', page:  name});
    if (app.currentPage === name
        && app.browserBack === false && (app.currentPage !== 'welcome' && app.currentPage !== 'welcome-user' && app.currentPage != 'profileLogin')) {
        app.browserBack = false;
        return;
    }
    app.browserBack = false;
    if (name === 'review') {
        if (app.iphone10 === true) {
            $('.stickyFooterX').css('position', 'sticky');
        }
    }
    if (name === 'welcome-user') {

        if (getNewFeaturesState() === null) {
            setNewFeaturesState();
            renderNewFeaturesList();
        }
        prepareEvaluationText();
        setLicenseTitle();

    }
    var browserHistoryLastItem = app.browserHistory[app.browserHistory.length - 1];

    while (app.browserHistory.length > 1 && app.browserHistory[0] === app.browserHistory[1]) {
        app.browserHistory.shift();
    }
    if (name && name.length > 0) {
        if (name === 'startupLogin' && app.browserHistory.length === 0) {
            app.browserHistory.push('startupLogin');
        }

        if (name === 'newFeatures') {
            setNewFeaturesState();
        }

        if (name === 'welcome-user') {
            app.browserHistory = [];
        }

        if (name === 'review') {
//			setConnectionValue(app.online);
            //		userHasLicenseSelectVersion();
            prepareMainPage();
            if (true) {//(mldisplay.reviewVerseFlowPos === 0) {
                if (true) { //(app.showSeldom === false) {
                    setupReviewPage();
                    if (!app.verse) {
                        app.verse = getVerseById(app.userPreferences.todayRotation.verses[0]);
                    }
                    /*
                                        getServerUserInfo(function (returnObj) {
                                            if (app.createdUser.length === 0) {memlokServer.syncReviewPageCB(returnObj)};
                                            if (app.online === true) {
                                                memlokServer.licenseExpired(checkLicenseExpirationCB);
                                            }
                                            isLicenseAboutToExpire();
                                            userHasLicense();
                                            setLicenseTitle();
                                            renderReview();
                                            renderReviewHome();
                                        });
                    */
                }

//				purchaseCB();
            }
            if (app.newUser && app.newUser === true) {
                $('.jsElAppNewUser').show();
                $('.jsElAppOldUser').hide();
            } else {
                $('.jsElAppNewUser').hide();
                $('.jsElAppOldUser').show();
            }
            app.browserHistory = [];
            app.newUser = false;
            if (app.flipStatus === true) {
                $('#personalNoteForm').addClass('collapse');
            } else {
                $('#personalNoteForm').removeClass('collapse');
            }
            if (app.verse.note && app.verse.note.length > 0) {
                displayNote (app.verse.note)
            }

        }

        if (name === 'myStudents') {
            app.browserHistory = ['review'];
        } else if (name === 'review') {
            app.browserHistory = ['review'];

        } else {
            browserHistoryLastItem = app.browserHistory[app.browserHistory.length - 1];
            if (browserHistoryLastItem === name) {
                app.browserHistory.pop();
            }
        }
        app.browserHistory.push(name);
        var displayTransition = transition || getSessionProp('transitionType');
        displayTransition = '';
        if (name === 'reviewText') {
            displayTransition = 'flip';
        }
        $.mobile.changePage($('#' + name), {transition: displayTransition});
  //      $.mobile.pushStateEnabled = false;
        if (name === 'startup') {
            app.browserHistory = ['startup', 'startup'];
        }
        if (name === 'review') {
            updateProfileDates();
            app.browserHistory = ['review'];
        }
        if (name === 'welcome') {
            app.showStoreDialog = true; //this is for the apple store to show the app purchase dialog
        }
        if (name === 'welcome-user') {
            app.showStoreDialog = false;
        }
    }
    app.currentPage = name;
    if (app.os === 'android') {
        cordova.plugins.Keyboard.hide();
    }
}

function browserHistoryFirst () {
    let browserHistoryFirstItem = app.browserHistory[0];
    app.browserHistory = [];
    app.browserHistory.push(browserHistoryFirstItem);
    return browserHistoryFirstItem;
}
function browserHistoryBack() {
    app.browserBack = true;
    if (app.browserHistory.length === 0) {
        if (app.userPreferences.userId === null) {
            return ('welcome')
        } else {
            return ('welcome-user');
        }
    }
    app.browserHistory.pop();
    let rValue = _.last(app.browserHistory);
    return rValue;
}

function browserHistoryBackSingle() {
    if (app.browserHistory.length <= 2) {
        app.browserHistory = ['review', 'review'];
    }
    return app.browserHistory.pop();
}

function androidBrowserHistoryBack() {
    app.backState.state = 'continue';
    if (app.browserHistory.length <= 2) {
        app.backState.state = 'exit';
        app.browserHistory = ['review', 'review'];
    } else {
        app.backState.state = 'continue';
    }
    app.browserHistory.pop();
    return app.browserHistory.pop();
}


function mlLoading(state) {
//    $.mobile.loading(state);
}


function setFormPlaceHolders() {
    $("#licenseList").attr('placeholder', placeHolders.multiText);
    $("#addUserToLicense").attr('placeholder', placeHolders.newUserId);
    $("#verseInput").attr('placeholder', placeHolders.verseInput);
    $("#startupEmail").attr('placeholder', placeHolders.email);
    $("#startupEmail2").attr('placeholder', placeHolders.email);
    $("#userName").attr('placeholder', placeHolders.yourName);
    $("#newUserPassword1").attr('placeholder', placeHolders.newUpdatePassword);
    $("#newUserPassword2").attr('placeholder', placeHolders.newUpdatePassword2);
    $("#newUserId").attr('placeholder', placeHolders.newUserId);
    $("#newPassword").attr('placeholder', placeHolders.newPassword);
    $("#newPassword2").attr('placeholder', placeHolders.newPassword2);
    $("#oldPassword").attr('placeholder', placeHolders.oldPassword);
    $("#userPassword").attr('placeholder', placeHolders.oldPassword);
    $("#newUpdatePassword").attr('placeholder', placeHolders.newUpdatePassword);
    $("#newUpdatePassword2").attr('placeholder', placeHolders.newUpdatePassword2);
    $("#userid").attr('placeholder', placeHolders.email);
    $("#password").attr('placeholder', placeHolders.oldPassword);
    $("#newEmail").attr('placeholder', placeHolders.newEmail);
//	$("#versionText").attr('placeholder',placeHolders.versionText);
    $("#verseSeparator").attr('placeholder', placeHolders.verseSeparator);
    $("#verseEndText").attr('placeholder', placeHolders.verseEndText);
//	$("#manSaysInput").attr('placeholder', placeHolders.verseEndText);
    $("#containsWords").attr('placeholder', placeHolders.containsWords);
    $("#topicText").attr('placeholder', placeHolders.topicText);
    $('#startupPasswordField1').attr('placeholder', placeHolders.newPassword);
    $('#startupPasswordField2').attr('placeholder', placeHolders.newPassword2);
    $('#sendToUserEmail').attr('placeholder', placeHolders.memlokUserId);
    $('#usersFirstName').attr('placeholder', placeHolders.yourName);


}


function setHeight(jq_in) {
    jq_in.each(function (index, elem) {
        // This line will work with pure Javascript (taken from NicB's answer):
        var scrollHeight = elem.scrollHeight + 25;
        elem.style.height = scrollHeight + 'px';
    });
}


function setAppHeight(jq_in) {
    jq_in.each(function (index, elem) {
        // This line will work with pure Javascript (taken from NicB's answer):
        var scrollHeight = elem.scrollHeight + 25;
        elem.style.height = 30000 + 'px';
    });
}

function renderReview(pageDisplayFunc, page, transition) {
    let pictureAssist = app.verse.hint || getPictureAssist(app.verse.id, app.verse.picture_id) || "";
    if (pictureAssist.length > 0) {
        app.verse.showPictureAssist = true;
    } else {
        app.verse.showPictureAssist = false;
    }

    renderTextCardDisplay(app.verse);
    renderImageCardDisplay(app.verse);
    if (pageDisplayFunc) {
        pageDisplayFunc(page, transition || 'slide');
    }
}


function renderReviewHome() {
    mldisplay.reviewVerseFlowPos = 0;
    if (!app.userPreferences.todayRotation) {
        app.userPreferences.todayRotation = {};
        app.userPreferences.todayRotation.verses = [];
        app.userPreferences.todayRotation.date = getMemLokDate();
    }
    setupReviewFlow(setupVerseListForReview());
    if (app.userPreferences.todayRotation && app.userPreferences.todayRotation.verses) {
        if (app.showSeldom === false) {
            app.verse = getVerseById(app.userPreferences.todayRotation.verses[0]);
        }
        setReviewFrequency(app.verse);
        renderTextCardDisplay(app.verse);
        renderImageCardDisplay(app.verse, false);

    }
}

function showDashboard() {
    if (app.license && app.license.dashboard && app.license.dashboard === true) {
        $('.jsElDashboard').show();
    } else {
        $('.jsElDashboard').hide();
    }
}

function refreshPage() {
    $.mobile.changePage(
        window.location.href,
        {
            allowSamePageTransition: true,
            transition: 'none',
            showLoadMsg: false,
            reloadPage: true
        }
    );
}
