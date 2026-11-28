/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 11/29/13
 * Time: 5:26 PM
 * To change this template use File | Settings | File Templates.
 */
var licenseCheckWorker, licenseAboutToExpireWorker;
var baseImageHeight = 60,
    baseImageWidth = 90,
    viewport;

function iPadSetup () {
    app.shimHeight = 30;
    app.innerWidth = window.innerWidth;
    app.innerHeight = window.outerHeight + 10;
    app.selectImageWidth = (innerWidth - 30) / 3;
    app.selectImageHeight = app.selectImageWidth * 2 / 3;
    app.cardBackHeight = ((parseInt(app.innerHeight)) - app.footerHeight - app.shimHeight - app.headerHeight);
}
var mobileDevice = {
    innerWidth: 0,
    innerHeight: 0,

    gameButtonStyle: '',

    device: "",
    deviceReadyFinished: false,
    deviceInfo: [{model: 'iPhone10,3', width: 375, height: 812},
        {model: 'iPhone10,6', width: 375, height: 812},

    ],


    pageSetup: function () {
        app.topicMarginPercent = 0.55;
        app.device = {};
        app.model = '';
        app.verseHeight = '6rem';
        app.verseWidth = '9rem';
        app.btnSize = 1.0;
        app.iPadScale = 1;
        app.btnTopicSize = 1.85;
        app.sideBarMenuWidth = 250;
        app.gameBtn = 1;
        app.footerHeight = 90;
        app.headerHeight = 30;
        app.shimHeight = 15;

        var adjustFont = 0.95,
            footerHeight = app.footerHeight,
            headerHeight = app.headerHeight,
            shimHeight = app.shimHeight,
            adjustOne = 0.80,
            adjustTwo = 0.71,
            adjustThree = 0.50;

        var userFont = 1.5,
            fixedFont = 1,
            headerFontSize = 1,
            isNotchIos = false,
            tempFont;
        app.worker = false;
        //alert('no workersupport');
//		//console.log ('\n****** window.innerHeight = ' + window.innerHeight + '****** window.innnerWidth = ' + window.innerWidth );
//		//console.log ('\n***** window.device =' + JSON.stringify(window.device));
//		alert ('\n***** window.device =' + JSON.stringify(window.device));
        if (window.device) {
            app.device = _.cloneDeep(window.device);
            app.os = window.device.platform;
            app.os = app.os.toLowerCase();
//			alert (JSON.stringify(window.device));
            if (!app.os) {
                app.os = 'ios';
            }
            app.os = app.os.toLowerCase();
            if (app.os === 'amazon-fireos' && window.device.version < '5.0.0') {
                app.backbuttonEvent = false;
            }

        } else {
            if (app.desktop === false) {
                app.os = 'android';
            }
        }

        if (app.os === 'mac os x' || app.os === 'android') {
            app.inappTarget = '_system';

        }

        app.device.os = app.os;
        var fontSize;
//		alert (JSON.stringify(windowInfo));
//		innerHeight = window.innerHeight;
        if (app.os === 'ios') {
            innerHeight = window.outerHeight + 10;
        } else {
            innerHeight = window.outerHeight - 10;
        }
        innerWidth = window.innerWidth;
        app.innerWidth = window.innerWidth;
        app.selectImageWidth = (innerWidth - 30) / 3;
        app.selectImageHeight = app.selectImageWidth * 2 / 3;

        if (app.os === 'ios') {
            app.model = window.device.model;
            model = window.device.model;
            deviceObj = _.find(this.deviceInfo, function (device) {
                return device.model === model;
            });

            if (deviceObj) {
                setTimeout(function () {
                    var viewheight = deviceObj.height;
                    var viewwidth = deviceObj.width;
                    var viewport = document.querySelector("meta[name=viewport]");
//				viewport.setAttribute("viewport-fit=cover, content", "height=" + viewheight + "px, width=" + viewwidth + "px, initial-scale=1.0");
                    viewport.setAttribute("viewport-fit=cover, width=viewwidth, height=viewheight,  initial-scale=1.0, user-scalable=no");
                }, 500);
            }

        }

        if (app.os === 'android') {
            setTimeout(function () {
                var viewheight = innerHeight;
                var viewwidth = innerWidth;
                var viewport = document.querySelector("meta[name=viewport]");
                viewport.setAttribute("content", "height=" + viewheight + "px, width=" + viewwidth + "px, initial-scale=1.0");
            }, 500);
        }
        if (app.os != 'win') {
//			alert("innerwidth = " + innerWidth + ' : innerHeight = ' + innerHeight);
        }

        app.innerHeight = innerHeight;
        app.innerWidth = innerWidth;
        if (innerHeight <= 550) {
            adjustFont = adjustOne;
        }
        if (innerHeight <= 500) {
            adjustFont = adjustTwo;
        }
        if (innerHeight <= 460) {
            adjustFont = adjustThree;
        }

        userFont = userFont * adjustFont;

        fixedFont = fixedFont * adjustFont;
        headerFontSize = headerFontSize * adjustFont * 1.2;

        memlokServer.serverPort = buildConfig.host + ':' + buildConfig.port;
        memlokServer.imageServerPort = buildConfig.imageHost + ':' + buildConfig.imagePort;
        memlokserverInitDb.serverPort = memlokServer.serverPort;
        if (!app.userSession) {
            app.userSession = {};
        }
        app.iOSLandscape = false;
        if (app.os === 'ios' && app.innerWidth > app.innerHeight) {
            app.iOSLandscape = true;
        }

//		mlConsoleLog ('ratio of ' +  pixelRatio + ' - inner' + this.innerWidth);
        fontSize = '16px';
        app.imageNumberTopRows = 2;

        app.reviewImageHeight = 0;
        app.reviewImageWidth = 0;

        function numOfImages() {
            return 1000;
        }

        fontSize = '12px';
        app.rem = 12;

        numberOfImages = numOfImages();
        app.imageInc = numberOfImages;
        app.imageDec = numberOfImages;
        app.imageEnd = numberOfImages;

        $('.topicFont').css('font-size', '1.3rem');
        app.fontSize = fontSize;
        $('html').css('font-size', app.fontSize);
        app.userSession.fontSize = '1rem';
        app.numberOfImages = app.imageEnd;

        setFixedFontSize(fixedFont);
        setFontsSizesInDoc(userFont);
        setHeaderFont(headerFontSize);
        setHeaderFontSize();

        if (buildConfig.desktop === true) {
            app.os = 'win';
        }
        if (!app.os) {
            app.os = 'ios';
        }

        app.sideNavTop = '0';
        app.cardBackHeight = ((parseInt(app.innerHeight)) - footerHeight - shimHeight - headerHeight);
        app.insideHeight = 165;
        app.scrollableMenuHeight = 300;

        app.verseFrameHeight = app.cardBackHeight - app.insideHeight + 50;
        app.reviewImageWidth = app.innerWidth * 0.8;
        app.reviewImageHeight = app.reviewImageWidth * 0.66;
        app.hintBoxHeight = app.cardBackHeight - app.reviewImageHeight - 224;
        app.iphone10 = false;
        if (app.os == 'ios') {
            app.verseFrameHeight = app.cardBackHeight - app.insideHeight;
//			alert(JSON.stringify(app.device));
            if (app.device.model.search('iPhone12,8') >= 0 &&
                app.device.model.search('iPhone14,6') >= 0 &&
                app.device.model.search('iPhone13,4') >= 0 &&
                app.device.model.search('iPhone10,3') < 0 &&
                app.device.model.search('iPhone10,6') < 0 &&
                app.device.model.search('iPhone11,2') < 0 &&
                app.device.model.search('iPhone11,4') < 0 &&
                app.device.model.search('iPhone11,6') < 0 &&
                app.device.model.search('iPhone11,8') < 0 &&
                app.device.model.search('iPhone12,1') < 0 &&
                app.device.model.search('iPhone12,3') < 0 &&
                app.device.model.search('iPhone12') < 0 &&
                app.device.model.search('iPhone15') < 0 &&
                app.device.model.search('iPhone16') < 0 &&
                app.device.model.search('iPhone17') < 0 &&
                app.device.model.search('iPhone18') < 0 &&
                app.device.model.search('iPhone12,8') < 0
            ) {

                /*
                                StatusBar.styleDefault();
                                StatusBar.styleBlackOpaque();
                                StatusBar.backgroundColorByName("blue");
                                //		$("body").addClass("ios7");
                                StatusBar.hide();
                */
//			$('body').append('<div id="ios7statusbar"/>');
            } else {
                app.sideNavTop = '30px';
                $('.scrollable-memlok-card-review').css('height', '65vh');
                app.cardBackHeight = ((parseInt(app.innerHeight)) - footerHeight - shimHeight - 60 - headerHeight);
                $('.bootstrap-dialog').css('top', '3rem');
                $('.stickyFooterX').css('position', 'sticky');

            }

            if (app.device.model.search('iPad') >= 0) {
                app.iPadScale = 2;
                if (screen.orientation.type.search ('portrait') >= 0) {
                    app.verseHeight = '12rem';
                    app.verseWidth = '18rem';

                } else {
                    app.verseHeight = '18rem';
                    app.verseWidth = '11rem';
                }
                app.userSession.fontSize = (1 * app.iPadScale).toString() + 'rem';
                app.btnTextSize = app.btnSize * 2;
                app.scrollableMenuHeight = 300;
                app.selectImageWidth = 300;
                app.selectImageHeight = 200;
                app.sideBarMenuWidth = app.sideBarMenuWidth * app.iPadScale;
                app.gameBtn = app.gameBtn * 3;
                app.topicMarginPercent = 0.75;
            } else {
                app.btnTextSize = app.btnSize;
            }
        } else {
            app.btnTextSize = app.btnSize;
        }

        tempFont = innerHeight * app.topicMarginPercent + "px";
        $('.scrollable-topic-menu').css({
            "overflow-x": "hidden",
            "overflow-y": "scroll",
            "max-height": tempFont,
        });

        tempFont = 1 * app.iPadScale + 'rem !important';

        $('.aboutFontSize').css({
            "font-size": tempFont
        });
        tempFont = 2 * app.iPadScale + 'rem !important';

        $('input, select, button, .ui-btn').css({
            "font-size": tempFont,
            "font-family": "sans-serif"
        });
        $('.imageDisplayBox').css({
            "float": "left",
            "margin": '5px'
        });

        gameButtonStyle = app.gameBtn + "rem;";
        $('.gameButtons').css({
            "font-size": gameButtonStyle,
        });

        app.imageHeight = app.selectImageHeight;
        app.imageWidth = app.selectImageWidth;

        if (app.desktop) {
            app.insideHeight = 145;

            app.verseFrameHeight = app.cardBackHeight - app.insideHeight;
            const nw = globalThis.nw;
            if (process.platform === "darwin") {
                var mb = new nw.Menu({type: 'menubar'});
                mb.createMacBuiltin('RoboPaint', {
                    hideEdit: false,
                });
                nw.Window.get().menu = mb;
            }
        }

        setFontSizeHTML();
        //for testing
        /*
                app.sideNavTop = '30px';
                app.iphone10 = true;
                $('.scrollable-memlok-card-review').css('height', '65vh');
                app.cardBackHeight = ((parseInt(app.innerHeight)) - footerHeight - shimHeight - 60 - headerHeight );
                $('.bootstrap-dialog').css('top', '3rem');
                $('.stickyFooterX').css('position', 'sticky');

                 */


//		mlConsoleLog('pixelRatio: app.imageWidth: app.imageHeight : number of images ' + pixelRatio + ': ' + app.imageWidth + ': ' + app.imageHeight + ': ' + numberOfImages);
// use when testing ios
//		app.os = 'ios';
        if (app.os === 'ios' ) {
            if (app.device.model && app.device.model.search('iPad') >= 0) {
                app.isiPad = true;
                iPadSetup();
 //               screen.orientation.unlock();
            } else {
 //               screen.orientation.lock('portrait');
                app.isiPad = false;
            }
        }

    }


};
