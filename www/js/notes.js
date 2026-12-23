function redisplayReviewText() {
    renderImageCard(app.verse);
    displayVerseText('flip');
    mlShowPage('reviewText', 'flip');
    memlokServer.verseAction(app.verse, 'reviewText');
}

function displayNote (note) {
    if (note) {
        $('#personalNote').html(note);
    } else {
        $('#personalNote').html("");
    }
}
function getNoteCB(note) {
    if (!note || !app.verse) {return}
    note.content = _.trim(note.content);
    app.verse.note = note.content;
    app.note = note.content;
    var noteLength = note.content.length;
    var element = document.getElementById("personalNote");

    app.verse.hasNote = note.hasNote || false;
    app.verse.noteLength = noteLength;
    $('#personalNote').html(note.content);
    try {
        element.setSelectionRange(app.verse.noteLength, app.verse.noteLength);
    } catch (e) {}
    app.blur = false;
}

function noteFocus() {
    $('#personalNote').addClass('user-text-box-border-black');
    if (app.os === 'android' || app.os === 'ios') {
 //       app.keyboard.show();
    }

}

function noteBlur() {
    $('#personalNote').removeClass('user-text-box-border-black');
//    updateNote();
    if (app.os === 'android' || app.os === 'ios') {
   //     app.keyboard.hide();
    }
}

function updateGetNoteCB(note) {
    getNoteCB(note);
}

function showNote(cb) {
    $('#personalNote').html("");
    if (app.verse) {
        var userInfo = {verseId: app.verse.id || app.verse.ID, email: app.userPreferences.userId};
        memlokServer.getNote(userInfo, cb);
    }
}

function editNoteForm(event) {
    event.stopPropagation();
    $('#personalNoteForm').show();
    $('#personalNote').html("");
}

function createNoteCB(noteObj) {
    var userInfo = {};
    userInfo.verseId = noteObj.verseId;
    userInfo.email = noteObj.email;
    app.userPreferences.userNotes = app.userPreferences.userNotes || [];
    app.userPreferences.userNotes.push(noteObj.verseId);
    app.userPreferences.userNotes = _.uniq(app.userPreferences.userNotes);
 //   memlokServer.getNote(userInfo, getNoteCB);
}

function createNoteFromVersesCB(noteObj) {
    var userInfo = {};
    userInfo.verseId = noteObj.verseId;
    userInfo.email = noteObj.email;
    app.userPreferences.userNotes = app.userPreferences.userNotes || [];
    app.userPreferences.userNotes.push(noteObj.verseId);
    app.userPreferences.userNotes = _.uniq(app.userPreferences.userNotes);
    memlokServer.getNote(userInfo);
}

function createNote(id) {
    var userInfo = {};
    userInfo.verseId = id;
    userInfo.email = app.userPreferences.userId;
    userInfo.content = _.trim($('#personalNote').val());
    app.blur = false;
    memlokServer.createNote(userInfo, createNoteCB);
    $('#personalNote').html("");
    event.preventDefault();
    return false;

}


function updateNoteCB(noteObj) {
    var userInfo = {};
    userInfo.verseId = noteObj.verseId;
    userInfo.email = noteObj.email;
    app.userPreferences.userNotes.push(noteObj.verseId);
    app.userPreferences.userNotes = _.uniq(app.userPreferences.userNotes);
    event.preventDefault();
    return false;
}

function writeNote(userInfo) {
    app.blur = true;
    if (userInfo.content === app.note) {
            return;
    }
    if (app.verse.hasNote && app.verse.hasNote === true) {
        memlokServer.updateNote(userInfo);
    } else if (userInfo.content && userInfo.content.length > 0) {
        createNote(app.verse.id || app.verse.ID);
        app.verse.hasNote = true;
    }
}

function updateNote() {
    if (!app.verse) {return}
    var userInfo = {};
    userInfo.verseId = app.verse.id || app.verse.ID;
    userInfo.email = app.userPreferences.userId;
    userInfo.content = _.trim($('#personalNote').val());
    console.log("updateNote - " + moment().format() +" ; " + userInfo.verseId + " ; " + userInfo.content.slice(0, 30) + " ; " + userInfo.email);
    // once a note is created, you cannot empty it. The note has to have text in it. This is a safety measure.
    if (userInfo.content.length <= 0 && app.note.length > 0) {
        console.log("no update - used app.note ; " + userInfo.content.slice(0, 30) );
    } else if (userInfo.content === app.note){
        console.log("updateNote content equal - no change ; " + userInfo.content.slice(0, 30) );
    }
    else if (userInfo.content.length > 0){
        console.log("updateNote - used userInfo.content ; " + userInfo.content.slice(0, 30) );
        writeNote(userInfo);
    } else {
        console.log("updateNote - no content no update");
    }
}


function scrollToNote() {
    var elmnt = document.getElementById("personalNote");
    elmnt.scrollIntoView();
    var length = app.verse.noteLength || 0;
    elmnt.setSelectionRange(length, length);
}

function viewNote(verseId) {
    var userInfo = {};
    userInfo.verseId = parseInt(verseId);
    userInfo.email = app.userPreferences.userId;
    $('#personalNote').html("");
    memlokServer.getNote(userInfo, getVerseNoteCB);
}

function getVerseNoteCB(note, hasNote) {
//	var noteLength = note.content.length;
    app.blur = false;
    var noteInput;
    var reference = generateReference(memlokDB.getVerseById(note.verseId));
    var noteText = note.content || '';

    var searchRegExp = /\n/g;
    var replaceWith = '&#13;&#10;';

    noteText = noteText.replace(searchRegExp, replaceWith);

    var personalNote = '<textarea id="pNote" class="form-control" placeholder="Input a new note here...">' + noteText + '</textarea>';
//	element.setSelectionRange(app.verse.noteLength, app.verse.noteLength);
    BootstrapDialog.show({
        title: reference + " NOTE",
        cssClass: 'verse-note-dialog',
        message: personalNote,
        buttons: [{
            label: 'Update',
            action: function (dialogItself) {
                noteInput = $('#pNote').val();
                noteInput = _.trim(noteInput);
                dialogItself.close();
//				noteInput = noteInput.replace(/<br\s*\/?>/gim, "\\n");
                updateVerseNote(note.verseId, noteInput, note.hasNote);

            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        },
            {
                label: 'Cancel',
                action: function (dialogItself) {
                    dialogItself.close();

                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            }],
        draggable: true,
        closable: false,
        onshow: function (dialogItself) {
            $('#pNote').val(note.content);
        }
    });

}

function updateVerseNote(verseId, userInput, hasNote) {
    if (hasNote === true) {
        var userInfo = {};
        userInfo.verseId = verseId;
        userInfo.email = app.userPreferences.userId;
        userInfo.content = userInput;
        memlokServer.updateNote(userInfo);
        event.preventDefault();
        return false;
    } else {
        createVerseNote(verseId, userInput);
    }
}


function createVerseNote(id, noteContent) {
    var userInfo = {};
    userInfo.verseId = id;
    userInfo.email = app.userPreferences.userId;
    userInfo.content = noteContent;
    memlokServer.createNote(userInfo, createNoteFromVersesCB);
    event.preventDefault();
    return false;

}