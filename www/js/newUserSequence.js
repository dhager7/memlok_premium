function introMaximumCardsHtml(start) {
    var numberOfCards = '';
    var pos = parseInt(start) + 6;
    var posStart = pos;
    var posEnd = pos + 30, daysText = '';
    while (pos < posEnd) {
        pos++;
        numberOfCards += '<li onclick="introRenderMaximumCardsPD(event);"><a ' + dropDownStyle + '>' + pos + '</a></li>';

    }

    $('#introMaximumCardsPDSelect').html(numberOfCards);
    daysText = $('#introMaximumCardsPDText').html();
    if (_.trim(daysText) === '') {
        $("#introMaximumCardsPDText").html(posStart + 1);
    }

    var count = mlConstants.maximumCardsPD;
    if (parseInt(count) <= posStart) {

        $("#introMaximumCardsPDText").html(posStart + 1);
    }

}

function introNumberOfReviewDaysHtml() {

    var daysHTML = '', daysText = '';
    var pos = 0;
    while (pos < 10) {
        pos++;
        daysHTML += '<li onclick="introRenderReviewDays(event);"><a ' + dropDownStyle + '>' + pos + '</a></li>';

    }
    daysText = $('#introNumberOfReviewDaysText').html();
    if (_.trim(daysText) === '') {
        $('#introNumberOfReviewDaysText').html(5);
    }
    $('#introNumberOfReviewDaysSelect').html(daysHTML);
}

function introRenderReviewDays(event) {
    $("#introNumberOfReviewDaysText").html(event.target.innerHTML);

    introMaximumCardsHtml(parseInt(event.target.innerHTML));


}

function introRenderMaximumCardsPD(event) {
    $("#introMaximumCardsPDText").html(event.target.innerHTML);
}


function createNewUserAccount(prefs) {
    memlokServer.createUser(prefs, function (returnObj) {
        var message = property.userCreated + prefs.userId;
        app.userPreferences = _.cloneDeep(returnObj.prefs);
        app.username = returnObj.username;
        app.email = returnObj.email;
        app.firstName = returnObj.firstName;
        setupReviewFlow(setupVerseListForReview());
        app.verse = getVerseById(prefs.verseBucket.daily[0]);
        jsNext('all-set');
    });
}

function validateUser(event) {
    event.stopPropagation();
    var prefs = validateEntries(event);
    if (!prefs.userId) {
        return;
    }

    memlokServer.exists(prefs.userId, function () {
            $('#emailCheck').html(property.userExists);
        },
        function () {
            app.license = null;
            app.licensed = false;
            createNewUserAccount(prefs);
        }
    );
    event.stopPropagation();
}

function validateEntries(event) {
    var pass1, pass2, userId;
    var firstName = _.trim($("#userName").val());
    resetErrorFieldsCreateAccount();

    $('#firstNameCheck').html('');
    $('#emailCheck').html('');
    $('#passwordCheck').html('');
    pass1 = _.trim($("#newUserPassword1").val());
    pass2 = _.trim($("#newUserPassword2").val());
    userId = _.trim($("#startupEmail").val());
    userId2 = _.trim($("#startupEmail2").val());
    var prefs = {};
    if (firstName === '') {
        $('#firstNameCheck').html('Please enter your first name.');
        event.stopPropagation();
        return {};
    }

    if (userId != userId2) {
        $('#emailCheck').html('Email addresses do not match');
        event.stopPropagation();
        return {};
    }
    if (!validator.isEmail(userId)) {
        $('#emailCheck').html('This is not a valid email');
        event.stopPropagation();
        return {};
    }
    if (pass1 != pass2) {
//				$("#noMatchPassword").removeClass("clear");
        $('#passwordCheck').html(property.passwordsDonotMatch);
        event.stopPropagation();
        return prefs;

    }
    if (!validator.isLength(pass1, 6)) {
        $('#passwordCheck').html(property.passNotLongEnough);
        event.stopPropagation();
        return prefs;
    }
    if (!validator.isLength(userId, 6)) {
        $('#passwordCheck').html(property.userIdNotLongEnough);
        event.stopPropagation();
        return prefs;
    }
    app.userId = userId.toLowerCase();
    app.newUserObj.userId = userId.toLowerCase();
    app.password = pass1;
    app.newUserObj.password = pass1;
    app.newUserObj.email = app.newUserObj.userId;
    app.newUserObj.firstName = firstName;
    app.newUserObj.version = app.newVersion;
    if (!app.newUserObj.verseBucket) {
        app.newUserObj.verseBucket = {};
        app.newUserObj.verseBucket.daily = [];
        app.newUserObj.verseBucket.frequent = [];
        app.newUserObj.verseBucket.occasional = [];
        app.newUserObj.verseBucket.seldom = [];
    }

    prefs = _.cloneDeep(app.newUserObj);
    return prefs;
//			prefs.lastName = $("#lastName").val();

}

function validateRestoredAccount() {
    memlokServer.exists(prefs.userId, function () {
            memlokServer.userHasLicense(
                function () {
                    restorePurchases();
                    //                   showWelcome();


                });
        }
    );

}

function validateActivatedAccount(event) {
    event.stopPropagation();
    var prefs = validateEntries(event);
    if (!prefs.userId) {
        return;
    }
    memlokServer.exists(prefs.userId, function () {
            $('#emailCheck').html(property.userExists);
        },
        function () {
            memlokServer.userHasLicense(
                function () {
                    jsPreferencesAccount();
                },
                function () {
                    app.license = null;
                    app.licensed = false;
                    $('#licenseCheck').html('There no license for this email. Make sure it is the email you used when purchasing or the email the reservation was sent to, otherwise CANCEL');

                });
        }
    );
    event.stopPropagation();
}

function jsAllSet() {
    var data = {};
    data.title = "WELCOME";
    data.template = '#intro-header-template';
    data.location = '#all-set-header';
    renderNavHeader(data);
    app.createdNewUser = true;
    /*
        memlokServer.userHasLicense(function () {
        }, function () {
            if ((app.newVersion !== '1' && app.newVersion !== 1) || ((app.userPreferences.kje === true || app.userPreferences.kje === 'true'))) {
                memlokServer.createLicense('evaluation', userHasLicenseCB);
            } else {
                app.license = null;
                userHasLicenseCB();
            }
        });
    */
    iosDeviceFixes();
//    memlokServer.userHasLicense(null, null, null);
}

function jsWelcomeUser() {
    var data = {};
    data.title = "WELCOME";
    data.template = '#nav-header-template';
    data.location = '#intro-welcome-user';
    data.menu = "welcomeSidenav";

    renderNavHeader(data);

    data.template = '#welcome-sidebar-template';
    data.location = '#welcome-sidebar';
    renderSidebar(data);
    if (app.userPreferences.firstName && app.userPreferences.firstName.length > 0) {
        $('#user-name').html(app.userPreferences.firstName);
        $('#not-name').html('Not ' + app.userPreferences.firstName + '?');
    } else {
        $('#user-name').html('');
        $('#not-name').html('');

    }
    $('#user-id').html(app.userPreferences.userId);
    $(".sidenav").css("top", app.sideNavTop);
    app.intro = false;
    hideFeaturesForAndroid();
    iosDeviceFixes();
    if (app.device && app.device.model && (app.device.model.search('iPhone9,1') >= 0 || app.device.model.search('iPhone14,6') >= 0 ||
        app.device.model.search('iPhone8,4') >= 0 ||
        app.device.model.search('iPhone12,8') >= 0)) {
        $('.ml-nav-header-b6').css('height', '60px');
    }


}

function renderIntroHeader(data) {
    var source = $(data.template).html();
    var template = Handlebars.compile(source);

    $(data.location).empty().html(template(data));

    app.addEventHandlers();
}

function renderIntroPrefs1(data) {
    var source = $(data.template).html();
    var template = Handlebars.compile(source);

    $(data.location).empty().html(template(data));

    app.addEventHandlers();
}

function jsSelectVersion(version, page) {
    var versions = mlConstants.versions;
    if (!page) {
        page = '';
    }
    _.forEach(versions, function (value) {
        $('#bible' + value + page).removeClass('icon-circles');
        $('#bible' + value + page).addClass('icon-radio-unchecked');
    });
    $('#bible' + 'KJE' + page).removeClass('icon-circles');
    $('#bible' + 'KJE' + page).addClass('icon-radio-unchecked');
    $('#bible' + version + page).addClass('icon-circles');

    if (page === '') {
        if (version === 'KJE') {
            app.newUserObj.kje = true;
            version = 'KJ';
        } else {
            app.newUserObj.kje = false;
        }
    } else {
        if (version === 'KJE') {
            app.userPreferences.kje = true;
            version = 'KJ';
        } else {
            app.userPreferences.kje = false;
        }

    }
    app.newVersion = versions.indexOf(version);

    app.newUserVersion = version;
}

function jsPreferences2() {
    var data = {};
    data.title = "ACCOUNT SET-UP";
    data.template = '#intro-header-template';
    data.location = '#introPrefs-2-header';
    renderNavHeader(data);
    introMaximumCardsHtml(5);
    introNumberOfReviewDaysHtml();
    mlShowPage('introPrefs-2');
    iosDeviceFixes();
}

function jsPreferences3() {
    var data = {};
    data.title = "ACCOUNT SET-UP";
    data.template = '#intro-header-template';
    data.location = '#introPrefs-3-header';
    renderNavHeader(data);
    iosDeviceFixes();
    if ($('#useRotate').val() === '') {
        $('#useRotate').val('ON');
    }
}

function jsPreferences4() {
    app.intro = true;
    app.introScrollHeight = 0;
    setupUpSearchArray();
    var data = {};
    data.title = "ACCOUNT SET-UP";
    data.template = '#intro-header-template';
    data.location = '#introPrefs-4-header';
    renderNavHeader(data);
    mlShowPage('introPrefs-4');
    iosDeviceFixes();
    createTopicListIntro(memlokDB.getStockTopics());
}

function jsPreferences5() {
    app.intro = true;
    app.introScrollHeight = 0;
    var data = {};
    data.title = "ACCOUNT SET-UP";
    data.template = '#intro-header-template';
    data.location = '#booksIntroHeader';
    renderNavHeader(data);
    mlShowPage('booksIntro');
    iosDeviceFixes();
    createBookListIntro(mlConstants.booksOfBible);
}

function resetErrorFieldsCreateAccount() {
    $('#licenseCheck').html('');
    $('#firstNameCheck').html('');
    $('#emailCheck').html('');
    $('#passwordCheck').html('');
}

//function createUnlicensedAccount
function createAccount(license) {
    var prefs;
    if (app.licensedNewUser === true) {
        prefs = _.cloneDeep(app.newUserObj);
        createNewUserAccount(prefs);
    } else {
        if (license) {
            $('#startupEmail').val(license.email);
            $('#startupEmail2').val(license.email);
        }
//        app.intro = true;
        app.introScrollHeight = 0;
        var data = {};
        data.title = "ACCOUNT SET-UP";
        data.template = '#intro-header-template';
        data.location = '#create-account-header';
        resetErrorFieldsCreateAccount();
        $('.jsElValidateUser').unbind();
        $(".jsElValidateUser").bind("click", function (e) {
            validateUser(e);
        });
        renderNavHeader(data);
        $('#hasLicense').hide();
        mlShowPage('create-account');
        iosDeviceFixes();
    }

}

function activateAccount(userId, password) {
    if (typeof userId === "object") {
        $('#startupEmail').val(userId.email);
        $('#startupEmail2').val(userId.email);
    } else {
        $('#startupEmail').val(userId);
        $('#startupEmail2').val(userId);
    }
    app.createHasLicense = true;
    app.intro = false;
    app.introScrollHeight = 0;
    var data = {};
    data.title = "ACCOUNT SET-UP";
    data.template = '#intro-header-template';
    data.location = '#create-account-header';
    renderNavHeader(data);
    resetErrorFieldsCreateAccount();
    $('.jsElValidateUser').unbind();
    $('.jsElValidateUser').bind("click", function (e) {
        validateActivatedAccount(e);
    });
    mlShowPage('create-account');
    iosDeviceFixes();
}

function jsActivateAccount() {
    memlokServer.isOnline(function () {
            activateAccount();
        },
        function () {
            BootstrapDialog.alert(property.slowNetworkCommuncation);
        }
    );


}

function jsPreferences() {
    memlokServer.isOnline(function () {
            app.licensedNewUser = false;
            var data = {};
            data.title = "ACCOUNT SET-UP";
            data.template = '#intro-header-template';
            data.location = '#introPrefs-1-header';
            renderNavHeader(data);
            app.newUserObj = createUser();
            mlShowPage('introPrefs-1');
            iosDeviceFixes();

        },
        function () {
            BootstrapDialog.alert(property.slowNetworkCommuncation);
        }
    );

}

function jsPreferencesAccount() {
    app.licensedNewUser = true;
    var data = {};
    data.title = "ACCOUNT SET-UP";
    data.template = '#intro-header-template';
    data.location = '#introPrefs-1a-header';
    renderNavHeader(data);
    jsSelectVersion('KJE', 'a');
    mlShowPage('introPrefs-1a');
    iosDeviceFixes();
}

function jsLogin() {
    memlokServer.isOnline(function () {

            var data = {};
            data.title = "SIGN IN";
            data.back = 'back';
            data.template = '#nav-header-template';
            data.location = '#profileLoginHeader';
            renderNavHeader(data);
            mlShowPage('profileLogin');
            iosDeviceFixes();
        },
        function () {
            BootstrapDialog.alert(property.slowNetworkCommuncation);
            app.appleRestore = false;
        }
    );

}

function jsLoginRestore() {
//    app.setupStore(app.os);
//    memlokServer.restorePurchases();
}

function toggleOnOff(event) {
    event.preventDefault();
    if ($('#useRotate').val() === 'ON') {
        $('#useRotate').val('OFF');
    } else if ($('#useRotate').val() === 'OFF') {
        $('#useRotate').val('ON');
    } else {
        $('#useRotate').val('ON');
    }
}

function welcomeTutorial() {
    var data = {};
    data.title = "TUTORIAL";
    data.template = '#intro-header-template';
    data.location = '#welcome-tutorial-header';
    renderNavHeader(data);
    mlShowPage('welcome-tutorial');
    iosDeviceFixes();
}

function jsNext(page) {

    app.introPage = page;
    if (page === 'introPrefs-2') {

        jsPreferences2();
        mlShowPage(page);
    }

    if (page === 'welcome-user') {

        jsWelcomeUser();

        mlShowPage(page);

    }

    if (page === 'welcome-tutorial') {
        var inVersion;
        inVersion = app.newUserVersion;
        if (inVersion === 'KJV') {
            inVersion = 'KJ';
        }

        app.newUserObj.version = mlConstants.versions.indexOf(inVersion);
        welcomeTutorial();
    }

    if (page === 'tutorial') {

        startLandingSequence();
    }

    if (page === 'introPrefs-3') {

        app.newUserObj.maximumCardsPerDay = $('#introMaximumCardsPDText').html();
        app.newUserObj.dailyCardsPD = $('#introNumberOfReviewDaysText').html();
        app.newUserObj.numberOfReviewDays = $('#introNumberOfReviewDaysText').html();
        jsPreferences3();

        mlShowPage(page);

    }
    if (page === 'introPrefs-4') {

        var rotate = $('#useRotate').val();
        if (rotate === 'ON') {
            rotate = true;
        } else {
            rotate = false;
        }
        app.newUserObj.rotation = rotate;
        jsPreferences4();
        mlShowPage(page);
    }

    if (page === 'booksIntro') {
        browserHistoryBackSingle();
        jsPreferences5();
        mlShowPage(page);
    }

    if (app.createHasLicense === false && page === 'create-account') {
        browserHistoryBackSingle();
//		alert (JSON.stringify(app.newUserObj));
        createAccount();
    } else if (app.createHasLicense === true && page === 'create-account') {
        createNewUserAccount(app.newUserObj);
    }

    if (page === 'all-set') {
        $('#selectVersion').show();
        jsAllSet();
        let span = document.getElementById("createdAccountId");
        let txt = document.createTextNode(app.userPreferences.userId);
        span.appendChild(txt);
        mlShowPage(page);
    }
}

function syncUser(event) {
    var verseList;
    if (app.online === false) {
        app.userPreferences.todayRotation.date = '';
        app.userPreferences.todayRotation.verses = getTodayVerses(app.userPreferences)
        verseList = _.cloneDeep(app.userPreferences.todayRotation.verses);
        app.userPreferences.todayRotation.date = getMemLokDate();
        memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
        setupReviewFlow(verseList);

        startUser(event);
    } else {
        memlokServer.todayVerses (app.userPreferences, app.forceReviewUpdate,function (verseList) {
            setupReviewFlow(verseList);
            app.userPreferences.todayRotation.verses = verseList;
            app.userPreferences.todayRotation.date = getMemLokDate();
            if (mldisplay.reviewVerseFlow.length > 0) {
                app.verse = getVerseById(mldisplay.reviewVerseFlow[0].id);
                setupVersePagesExt(app.verse, true);
                firstVerse();
                mlShowPage('review');
                //              startUser(event); //make no difference
            }

        }, function (error) {
            BootstrapDialog.alert("You are not connected to the server. Reviews will not be updated until you are connected to the server. Please check your internet connection and try again.");
        });
    }
}

function showNewUserFeatures() {
    var userMessage = '';
    if (!app.userPreferences.showReviewAid1) {
        userMessage = 'You can swipe left to go to the next card or swipe right to go to the previous card.\n\n' +
            'You can tap the picture to go through the hints.\n\n' +
            'Users can now take a clean screen snapshot of a verse and image to use for the lock screen. ' +
            'This is accessible with the camera button on the review picture screen.';
        BootstrapDialog.show({
            title: "REVIEW FEATURES",
            message: userMessage,
            buttons: [{
                label: 'Close',
                action: function (dialogItself) {
                    dialogItself.close();
                    app.userPreferences.showReviewAid1 = true;
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok'
            }],
            closable: false, // <-- Default value is false
            draggable: true // <-- Default value is false
        });
    }
    return userMessage;
}

function startUser(event) {
    var userMessage =   'There are no verses to display because your trial has expired. Please upgrade or use the free King James Version verses.';
//    updateProfileDates();
    fillOutVerseBucket(app.userPreferences);
    if (event) {
        event.stopPropagation();
    }
    showNewUserFeatures();

    if (verseBucketLengthReview() > 0 && usableVerses().length <= 0) {
        userMessage = 'There are no verses to display because your trial has expired. Please upgrade or use the free King James Version verses.';
        BootstrapDialog.show({
            title: "NO VERSES TO DISPLAY",
            message: userMessage,
            buttons: [{
                label: 'Close',
                action: function (dialogItself) {
                    dialogItself.close();
                    showStartPage();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok'
            }],
            closable: false, // <-- Default value is false
            draggable: true // <-- Default value is false
        });
    } else if (verseBucketLengthReview() === 0 && app.showSeldom === false) {
        userMessage = 'You have deleted or moved your review cards to seldom. Please add more from Topics or Bible verses or move your verses from seldom.'
        BootstrapDialog.show({
            title: "NO VERSES TO DISPLAY",
            message: userMessage,
            buttons: [{
                label: 'Close',
                action: function (dialogItself) {
                    dialogItself.close();
                    showStartPage();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok'
            }],
            closable: false, // <-- Default value is false
            draggable: true // <-- Default value is false
        });
    } else {
        if (app.showSeldom === false ) {
            createTodayRotations();
        }


    }
}

function startLandingWelcome() {
    var data = {};
    data.title = "WELCOME";
    data.template = '#intro-header-template';
    data.location = '#intro-welcome';

    renderIntroHeader(data);
    $('.tutorial-closebtn').hide();
    $('.tutorial-got-it-btn').hide();
    app.newUserObj = createUser();
    mlShowPage('welcome');
    iosDeviceFixes();
}


function setupTutorialPage() {
    $('#carousel-control-next').show();
    $('#carousel-control-next-final').hide();
    $('#tutorialCarousel').carousel('pause');
    $('#tutorialCarousel').carousel({interval: 0});
    $('#tutorialCarousel').carousel(0);
    app.tutorialReturnPage = app.currentPage;
    mlShowPage('tutorial');

    $('#carousel-controls').removeClass('d-none');
}


function startLandingSequence() {
    var data = {};
    data.title = "WELCOME";
    data.template = '#intro-header-template';
    data.location = '#intro-welcome';
    renderIntroHeader(data);
    $('.tutorial-closebtn').hide();
    $('#gotIt').hide();
    $('#leaveTutorial').hide();
    setupTutorialPage();
    iosDeviceFixes();
//	mlShowPage('tutorial');
}


function showTutorial() {

    $('.tutorial-closebtn').show();
    $('#gotIt').hide();
    $('#leaveTutorial').hide();
    setupTutorialPage();
    iosDeviceFixes();
}

function resetAndStartAgain() {
    app.tutorial = false;
    $('#howManyDays').val('5');
    $('#cardsPerDay').val('12');
    $('#useRotate').val('ON');
    $("#userName").val('');

    $('#firstNameCheck').html('');
    $('#emailCheck').html('');
    $('#passwordCheck').html('');
    $('#newUserPassword1').val('');
    $('#newUserPassword2').val('');
    $('#startupEmail').val('');
    $('#startupEmail2').val('');
    jsSelectVersion('KJ');
    startLandingWelcome();
}
