/**
 * Recite a verse out loud and check it against the card.
 *
 * Opened from the microphone icon on the picture side of the review card. The
 * user says the reference, then the verse. The phone's speech recognition turns
 * it into text (cordova-plugin-speechrecognition, iOS and Android only), and
 * the text is lined up with the verse to count the words that were missed.
 *
 * The first half of this file only compares text and needs no page or plugin.
 */

/* ---------- Comparing text ---------- */

var reciteUnits = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
    'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
var reciteTens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

// Words speech recognition cannot tell apart, or writes in their modern form.
var reciteSoundAlikes = [
    ['ye', 'yee', 'yea', 'yeah', 'you'], ['thee', 'the'], ['thy', 'thigh', 'die'], ['thou', 'though', 'thow'],
    ['unto', 'onto'], ['lo', 'low'], ['o', 'oh', 'owe'], ['son', 'sun'], ['their', 'there', 'theyre'],
    ['to', 'too', 'two'], ['for', 'four', 'fore'], ['one', 'won'], ['eight', 'ate'], ['him', 'hymn'],
    ['know', 'no'], ['knew', 'new'], ['hear', 'here'], ['whole', 'hole'], ['holy', 'wholly'], ['pray', 'prey'],
    ['praise', 'prays', 'preys'], ['peace', 'piece'], ['right', 'write', 'rite'], ['reign', 'rain', 'rein'],
    ['vain', 'vein', 'vane'], ['way', 'weigh'], ['wait', 'weight'], ['bear', 'bare'], ['by', 'buy', 'bye'],
    ['be', 'bee'], ['sea', 'see'], ['seen', 'scene'], ['flee', 'flea'], ['heal', 'heel'], ['soul', 'sole'],
    ['meat', 'meet', 'mete'], ['made', 'maid'], ['not', 'knot'], ['night', 'knight'], ['our', 'hour'],
    ['or', 'ore', 'oar'], ['altar', 'alter'], ['profit', 'prophet'], ['principal', 'principle'], ['wear', 'where'],
    ['whose', 'whos'], ['its', 'it s'], ['in', 'inn'], ['all', 'awl'], ['mourn', 'morn'], ['steal', 'steel'],
    ['sow', 'sew', 'so'], ['sown', 'sewn'], ['threw', 'through'], ['great', 'grate'], ['manner', 'manor'],
    ['labour', 'labor'], ['saviour', 'savior'], ['honour', 'honor'], ['favour', 'favor'], ['neighbour', 'neighbor'],
    ['shew', 'show', 'shoe'], ['sheweth', 'showeth', 'shows'], ['spake', 'spoke', 'speak'], ['wrought', 'rot', 'rought'],
    ['hath', 'has', 'half'], ['doth', 'does', 'doeth'], ['saith', 'says', 'sayeth'], ['lest', 'least'],
    ['ought', 'aught'], ['nought', 'naught', 'not'], ['amen', 'ahmen']
];

// Words people put around a reference: "the book of John chapter 3 verses 16 through 18".
var reciteReferenceFillers = ['the', 'book', 'of', 'gospel', 'according', 'to', 'chapter', 'verse', 'verses', 'through',
    'thru', 'and', 'dash', 'colon', 'saint', 'st'];

function reciteNumberWords(number) {
    var n = parseInt(number, 10);
    var words = [];
    if (n >= 1000000) {
        return [String(n)];
    }
    if (n >= 1000) {
        words = reciteNumberWords(Math.floor(n / 1000)).concat(['thousand']);
        n = n % 1000;
        if (n === 0) {
            return words;
        }
    }
    if (n >= 100) {
        words = words.concat([reciteUnits[Math.floor(n / 100)], 'hundred']);
        n = n % 100;
        if (n === 0) {
            return words;
        }
    }
    if (n >= 20) {
        words.push(reciteTens[Math.floor(n / 10)]);
        n = n % 10;
        if (n === 0) {
            return words;
        }
    }
    words.push(reciteUnits[n]);
    return words;
}

/* Lower-case words without punctuation; digits become words, so "3:16" is three sixteen. */
function reciteTokens(text) {
    var clean = String(text || '').toLowerCase()
        .replace(/<[^>]*>/g, ' ')
        .replace(/(\d),(?=\d{3}\b)/g, '$1')
        .replace(/\b1st\b/g, 'first').replace(/\b2nd\b/g, 'second').replace(/\b3rd\b/g, 'third')
        .replace(/['’‘`]/g, '');
    var tokens = [];
    (clean.match(/[a-zÀ-ɏ]+|\d+/g) || []).forEach(function (word) {
        if (/^\d/.test(word)) {
            tokens = tokens.concat(reciteNumberWords(word));
        } else {
            tokens.push(word);
        }
    });
    return tokens;
}

function reciteDistance(a, b) {
    var row = [];
    var i, j, previous, current;
    for (j = 0; j <= b.length; j++) {
        row[j] = j;
    }
    for (i = 1; i <= a.length; i++) {
        previous = row[0];
        row[0] = i;
        for (j = 1; j <= b.length; j++) {
            current = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
            previous = current;
        }
    }
    return row[b.length];
}

/* lenient: names and old verb forms, which speech recognition often spells its own way. */
function reciteSameWord(expected, heard, lenient) {
    if (expected === heard) {
        return true;
    }
    var alike = reciteSoundAlikes.some(function (group) {
        return group.indexOf(expected) >= 0 && group.indexOf(heard) >= 0;
    });
    if (alike) {
        return true;
    }
    var old = expected.match(/^(.{2,})(eth|est)$/);
    if (old && heard.length >= 3) {
        // "believeth" heard as "believes", "believe it" or "believed".
        var stem = old[1].replace(/i$/, 'y');
        var plain = heard.replace(/(es|s|ed|d|eth|est|e)$/, '').replace(/i$/, 'y');
        if (plain === stem || plain === stem.replace(/(.)\1$/, '$1')) {
            return true;
        }
    }
    return !!lenient && expected.length >= 5 &&
        reciteDistance(expected, heard) <= Math.floor(expected.length / 4) + (expected.length >= 7 ? 1 : 0);
}

/* The verse as displayed words, each with the spoken words it stands for. */
function reciteVerseWords(scripture) {
    var text = $.trim(String(scripture || '').replace(/<[^>]*>/g, ' '));
    var sentenceStart = true;
    var words = [];
    (text.match(/[^\s\-–—]+[\-–—]*|[\-–—]+/g) || []).forEach(function (display) {
        var tokens = reciteTokens(display);
        words.push({
            text: display,
            tokens: tokens,
            name: !sentenceStart && /^[^A-Za-z]*[A-Z]/.test(display),
            missed: false
        });
        if (tokens.length > 0) {
            sentenceStart = /[.!?:;,"”]$/.test(display);
        }
    });
    return words;
}

/**
 * Line the heard words up with the verse, keeping as many verse words as
 * possible. Extra words cost almost nothing, so starting over does not count
 * against the user. "for ever" and "forever" are the same.
 */
function reciteAlign(expected, heard) {
    var n = expected.length, m = heard.length;
    var extra = 0.001;
    var cost = [], step = [];
    var i, j;

    function better(value, name) {
        if (value < cost[i][j]) {
            cost[i][j] = value;
            step[i][j] = name;
        }
    }

    for (i = 0; i <= n; i++) {
        cost[i] = [];
        step[i] = [];
        for (j = 0; j <= m; j++) {
            cost[i][j] = (i === 0 && j === 0) ? 0 : Infinity;
            if (i > 0 && j > 0 && reciteSameWord(expected[i - 1].token, heard[j - 1], expected[i - 1].name)) {
                better(cost[i - 1][j - 1], 'match');
            }
            if (i > 1 && j > 0 && expected[i - 2].token + expected[i - 1].token === heard[j - 1]) {
                better(cost[i - 2][j - 1], 'joined');
            }
            if (i > 0 && j > 1 && expected[i - 1].token === heard[j - 2] + heard[j - 1]) {
                better(cost[i - 1][j - 2], 'split');
            }
            if (i > 0) {
                better(cost[i - 1][j] + 1, 'missed');
            }
            if (j > 0) {
                better(cost[i][j - 1] + extra, 'extra');
            }
        }
    }

    var missed = [], extras = [], firstMatch = m;
    i = n;
    j = m;
    while (i > 0 || j > 0) {
        switch (step[i][j]) {
            case 'match':
                i--;
                j--;
                firstMatch = j;
                break;
            case 'joined':
                i -= 2;
                j--;
                firstMatch = j;
                break;
            case 'split':
                i--;
                j -= 2;
                firstMatch = j;
                break;
            case 'missed':
                i--;
                missed.unshift(i);
                break;
            default:
                j--;
                extras.unshift(j);
        }
    }
    return {missed: missed, extras: extras, firstMatch: firstMatch};
}

/* Number words to digits. With join, "twenty three" is 23; without it, 20 and 3. */
function reciteReferenceKey(tokens, join) {
    var letters = '', digits = '';
    var words = tokens.filter(function (token) {
        return reciteReferenceFillers.indexOf(token) < 0;
    });
    var i = 0, unit, ten, value, next;
    if (['first', 'second', 'third'].indexOf(words[0]) >= 0) {
        words[0] = ['one', 'two', 'three'][['first', 'second', 'third'].indexOf(words[0])];
    } else if (/^i{1,3}$/.test(words[0] || '')) {
        words[0] = reciteUnits[words[0].length];
    }
    // Where a number is expected, "to", "for" and "ate" are numbers too.
    while (i < words.length) {
        unit = reciteUnits.indexOf({'for': 'four', 'won': 'one', 'ate': 'eight', 'too': 'two'}[words[i]] || words[i]);
        ten = reciteTens.indexOf(words[i]);
        if (unit < 0 && ten < 2) {
            letters += words[i];
            i++;
            continue;
        }
        value = unit >= 0 ? unit : ten * 10;
        i++;
        if (words[i] === 'hundred' && unit > 0) {
            value = unit * 100;
            i++;
            next = reciteTens.indexOf(words[i]);
            if (next >= 2) {
                value += next * 10;
                ten = next;
                i++;
            } else if (reciteUnits.indexOf(words[i]) > 0) {
                value += reciteUnits.indexOf(words[i]);
                i++;
            }
        }
        next = reciteUnits.indexOf(words[i]);
        if (join && ten >= 2 && next > 0 && next < 10) {
            value += next;
            i++;
        }
        digits += value;
    }
    return {letters: letters.replace(/^psalms$/, 'psalm').replace(/^songsongs$/, 'songsolomon'), digits: digits};
}

function reciteIsReference(tokens, reference) {
    var wanted = reciteReferenceKey(reciteTokens(reference), true);
    return [true, false].some(function (join) {
        var said = reciteReferenceKey(tokens, join);
        return said.digits === wanted.digits && said.letters.length > 0 &&
            reciteDistance(wanted.letters, said.letters) <= Math.max(1, Math.floor(wanted.letters.length / 4));
    });
}

/* How many words at the start of tokens are the reference; 0 when they are not. */
function reciteReferenceLength(tokens, reference) {
    var limit = Math.min(tokens.length, 20);
    for (var k = 2; k <= limit; k++) {
        // "3:20" must not accept the start of "3:21".
        var halfNumber = (reciteTens.indexOf(tokens[k - 1]) >= 2 || tokens[k - 1] === 'hundred') &&
            (reciteUnits.indexOf(tokens[k]) > 0 || reciteTens.indexOf(tokens[k]) >= 2);
        if (!halfNumber && reciteIsReference(tokens.slice(0, k), reference)) {
            return k;
        }
    }
    return 0;
}

/**
 * @returns {{referenceOk, referenceHeard, total, missedCount, words, extras}}
 */
function reciteScore(reference, scripture, heardText) {
    var heard = reciteTokens(heardText);
    var words = reciteVerseWords(scripture);
    var expected = [];
    words.forEach(function (word, index) {
        word.tokens.forEach(function (token) {
            expected.push({token: token, name: word.name, word: index});
        });
    });

    var referenceLength = reciteReferenceLength(heard, reference);
    var spoken = heard.slice(referenceLength);

    // Many people say the reference again after the verse.
    for (var k = 2; k <= Math.min(spoken.length, 20); k++) {
        if (reciteIsReference(spoken.slice(-k), reference)) {
            spoken = spoken.slice(0, -k);
            break;
        }
    }

    var aligned = reciteAlign(expected, spoken);
    aligned.missed.forEach(function (index) {
        words[expected[index].word].missed = true;
    });

    var referenceHeard = '';
    var extras = aligned.extras;
    if (!referenceLength) {
        // Whatever came before the verse was meant as the reference.
        referenceHeard = spoken.slice(0, Math.min(aligned.firstMatch, 12)).join(' ');
        extras = extras.filter(function (index) {
            return index >= aligned.firstMatch;
        });
    }

    var counted = words.filter(function (word) {
        return word.tokens.length > 0;
    });
    return {
        referenceOk: referenceLength > 0,
        referenceHeard: referenceHeard,
        total: counted.length,
        missedCount: _.filter(counted, 'missed').length,
        words: words,
        extras: extras.map(function (index) {
            return spoken[index];
        })
    };
}

/**
 * Score what was said when the phone offers several guesses for each stretch of
 * speech. A guess is used whole, and only when it fits better than the phone's
 * first one; words from different guesses are not mixed.
 * @param segments [[first guess, second guess, ...], ...] in the order spoken
 */
function reciteBestScore(reference, scripture, segments) {
    var chosen = segments.map(function (guesses) {
        return guesses[0];
    });
    var best = reciteScore(reference, scripture, chosen.join(' '));
    var referenceOk = best.referenceOk;
    segments.forEach(function (guesses, index) {
        _.uniq(guesses).slice(1).forEach(function (guess) {
            if (best.missedCount === 0 && referenceOk) {
                return;
            }
            var attempt = chosen.slice();
            attempt[index] = guess;
            var score = reciteScore(reference, scripture, attempt.join(' '));
            referenceOk = referenceOk || score.referenceOk;
            if (score.missedCount < best.missedCount ||
                (score.missedCount === best.missedCount && score.referenceOk && !best.referenceOk)) {
                best = score;
                chosen = attempt;
            }
        });
    });
    // The reference may be right in one guess and the verse in another.
    if (referenceOk && !best.referenceOk) {
        best.referenceOk = true;
        best.referenceHeard = '';
    }
    return best;
}

/* ---------- Listening ---------- */

var reciteConst = {
    language: 'en-US',
    guesses: 5,              // how many versions of what it heard to ask the phone for
    restartDelay: 300,       // ms; a session that just ended needs a moment before the next one
    idleCheck: 2000,         // ms without a new word before checking that iOS still listens
    settleTime: 900,         // ms without a new word after Done before scoring
    settleLimit: 2500,       // ms after Done when scoring starts regardless
    maxFailures: 5,          // errors in a row before giving up
    maxListening: 5 * 60000  // ms; the microphone never stays on longer than this
};

// The recitation in progress, or null.
var reciteListener = null;

function recitePlugin() {
    return window.plugins && window.plugins.speechRecognition;
}

/* Ask for the microphone when needed. done(error) with a reciteProperties text. */
function reciteCheckPermission(done) {
    var plugin = recitePlugin();
    if (!plugin) {
        done(reciteProperties.notAvailable);
        return;
    }
    plugin.isRecognitionAvailable(function (available) {
        if (!available) {
            done(reciteProperties.notAvailable);
            return;
        }
        plugin.hasPermission(function (granted) {
            if (granted) {
                done(null);
                return;
            }
            plugin.requestPermission(function () {
                done(null);
            }, function () {
                done(reciteProperties.noPermission);
            });
        }, function () {
            done(reciteProperties.noPermission);
        });
    }, function () {
        done(reciteProperties.notAvailable);
    });
}

/**
 * Listen until finish() or cancel(), through any pauses.
 *
 * The phone ends a listening session by itself: Android after a short silence,
 * iOS after about a minute. Each time, the words so far are kept and a new
 * session starts.
 */
function reciteCreateListener(onText, onDone, onError) {
    var kept = [];            // text of the sessions that ended
    var keptGuesses = [];     // all guesses for those sessions, the text above first
    var current = '';         // text of the session in progress
    var currentGuesses = [];
    var lastSession = 0;      // newest session asked for
    var session = 0;          // newest session that delivered words
    var failures = 0;
    var lastChange = Date.now();
    var finishing = 0;        // time Done was tapped
    var running = false;      // Android: a session is in progress
    var closed = false;
    var started = Date.now();
    var timer = null;

    function text() {
        return kept.concat(current ? [current] : []).join(' ');
    }

    function keepCurrent() {
        if (current) {
            kept.push(current);
            keptGuesses.push(currentGuesses);
            current = '';
            currentGuesses = [];
        }
    }

    function close() {
        closed = true;
        clearInterval(timer);
        recitePlugin().stopListening(_.noop, _.noop);
        if (reciteListener === listener) {
            reciteListener = null;
        }
    }

    function restartSoon() {
        setTimeout(function () {
            if (!closed && !finishing) {
                listen();
            }
        }, reciteConst.restartDelay);
    }

    function heard(id, matches) {
        var words = $.trim((matches && matches[0]) || '');
        if (closed || id < session) {
            return;
        }
        if (id > session) {
            keepCurrent();
            session = id;
        }
        if (!words) {
            return;
        }
        failures = 0;
        var guesses = _.compact(_.map(matches, $.trim));
        if (words === current) {
            // The last result often has the same text but more guesses.
            currentGuesses = _.union(currentGuesses, guesses);
            // iOS repeats the text when it ends the session.
            if (app.os === 'ios') {
                restartSoon();
            }
            return;
        }
        // After a pause some iOS versions start the text over; keep what was there.
        var before = reciteTokens(current).length;
        if (app.os === 'ios' && before >= 3 && reciteTokens(words).length <= before / 2) {
            keepCurrent();
        }
        current = words;
        currentGuesses = guesses;
        lastChange = Date.now();
        onText(text());
    }

    function failed(id, error) {
        var reason = String(error);
        // "Ongoing": the check that iOS still listens found that it does.
        if (closed || id < session || /ongoing/i.test(reason)) {
            return;
        }
        console.log('recite: session ended', reason);
        running = false;
        // Silence is not a failure: the user may be thinking.
        if (!/no match|no speech/i.test(reason)) {
            failures++;
        }
        if (failures >= reciteConst.maxFailures || /permission/i.test(reason)) {
            close();
            onError(/permission/i.test(reason) ? reciteProperties.noPermission : reciteProperties.failed);
            return;
        }
        restartSoon();
    }

    function listen() {
        var id = ++lastSession;
        // Cordova drops the callback once Android sends its last result, which is
        // the only sign that the session is over: the results look the same.
        var callbackId = 'SpeechRecognition' + cordova.callbackId;
        if (app.os !== 'ios') {
            running = true;
        }
        recitePlugin().startListening(function (matches) {
            heard(id, matches);
            if (app.os !== 'ios') {
                setTimeout(function () {
                    if (id === lastSession && !cordova.callbacks[callbackId]) {
                        running = false;
                        restartSoon();
                    }
                }, 0);
            }
        }, function (error) {
            failed(id, error);
        }, {language: reciteConst.language, matches: reciteConst.guesses, showPartial: true, showPopup: false});
    }

    function tick() {
        var now = Date.now();
        var quiet = now - Math.max(lastChange, finishing);
        if (finishing) {
            if (quiet >= reciteConst.settleTime && (!running || now - finishing >= reciteConst.settleLimit) ||
                now - finishing >= reciteConst.settleLimit) {
                close();
                onDone(keptGuesses.concat(current ? [currentGuesses] : []));
            }
            return;
        }
        if (now - started >= reciteConst.maxListening) {
            finishing = now;
            return;
        }
        if (app.os === 'ios' && quiet >= reciteConst.idleCheck) {
            // Starts a session when the last one ended; otherwise iOS answers "Ongoing".
            lastChange = now;
            listen();
        }
    }

    var listener = {
        finish: function () {
            finishing = finishing || Date.now();
        },
        cancel: function () {
            if (!closed) {
                close();
            }
        }
    };
    listen();
    timer = setInterval(tick, 200);
    return listener;
}

/* ---------- Dialog ---------- */

/* Opened from the microphone icon on the picture side of the review card. */
function showReciteVerse(id) {
    var verse = getVerseById(id);
    if (!verse) {
        return;
    }
    if (app.verseText) {
        stopSpeaking();
    }
    var body = $('<div class="recite-verse"></div>');
    var closed = false;
    var cssClass = 'ui-btn-dialog-small btn-outline-memlok aleft';

    function buttons(dialog, names) {
        ['recite-cancel', 'recite-done', 'recite-again', 'recite-close'].forEach(function (name) {
            dialog.getButton(name).toggle(names.indexOf(name) >= 0);
        });
    }

    function showMessage(dialog, message) {
        body.empty().append($('<p></p>').text(message));
        buttons(dialog, ['recite-again', 'recite-close']);
    }

    function start(dialog) {
        body.empty().append($('<p></p>').text(reciteProperties.starting));
        buttons(dialog, ['recite-cancel']);
        reciteCheckPermission(function (error) {
            if (closed) {
                return;
            }
            if (error) {
                showMessage(dialog, error);
                return;
            }
            var live = $('<p class="recite-heard" aria-live="polite"></p>');
            body.empty().append(
                $('<p class="recite-listening"><span class="moonfont icon-mic"></span> </p>')
                    .append(document.createTextNode(reciteProperties.instructions)), live);
            buttons(dialog, ['recite-cancel', 'recite-done']);
            dialog.getButton('recite-done').prop('disabled', false).text(reciteProperties.done);
            reciteListener = reciteCreateListener(function (text) {
                live.text(text).scrollTop(live[0].scrollHeight);
            }, function (segments) {
                if (segments.length > 0) {
                    body.empty().append(reciteResultHtml(reciteBestScore(generateReference(verse), verse.scripture, segments),
                        generateReference(verse)));
                    buttons(dialog, ['recite-again', 'recite-close']);
                } else {
                    showMessage(dialog, reciteProperties.nothingHeard);
                }
            }, function (message) {
                showMessage(dialog, message);
            });
        });
    }

    BootstrapDialog.show({
        title: reciteProperties.title,
        message: body,
        closable: false,
        onshown: start,
        onhide: function () {
            closed = true;
            if (reciteListener) {
                reciteListener.cancel();
            }
        },
        buttons: [{
            id: 'recite-cancel',
            label: reciteProperties.cancel,
            cssClass: cssClass,
            action: function (dialog) {
                dialog.close();
            }
        }, {
            id: 'recite-done',
            label: reciteProperties.done,
            cssClass: cssClass,
            action: function (dialog) {
                if (reciteListener) {
                    dialog.getButton('recite-done').prop('disabled', true).text(reciteProperties.checking);
                    reciteListener.finish();
                }
            }
        }, {
            id: 'recite-again',
            label: reciteProperties.tryAgain,
            cssClass: cssClass,
            action: start
        }, {
            id: 'recite-close',
            label: reciteProperties.close,
            cssClass: cssClass,
            action: function (dialog) {
                dialog.close();
            }
        }]
    });
}

function reciteResultHtml(score, reference) {
    var summary = reciteProperties.perfect;
    if (score.missedCount > 0) {
        summary = (score.missedCount === 1 ? reciteProperties.missedOne : reciteProperties.missed)
            .replace('{missed}', score.missedCount).replace('{total}', score.total);
    }
    var referenceText = reciteProperties.referenceOk;
    if (!score.referenceOk) {
        referenceText = score.referenceHeard ?
            reciteProperties.referenceWrong.replace('{heard}', score.referenceHeard) :
            reciteProperties.referenceMissing;
    }

    var verse = $('<p class="recite-result-verse"></p>');
    score.words.forEach(function (word) {
        verse.append($('<span></span>').toggleClass('recite-missed', word.missed).text(word.text),
            document.createTextNode(/[\-–—]$/.test(word.text) ? '' : ' '));
    });

    var result = $('<div></div>').append(
        $('<p class="recite-summary"></p>').text(summary),
        $('<p></p>').append($('<b></b>').text(reference), document.createTextNode(' – ' + referenceText)),
        verse);
    if (score.extras.length > 0) {
        result.append($('<p class="recite-extras"></p>').text(reciteProperties.extras + ' ' + score.extras.join(' ')));
    }
    return result;
}

// Never keep the microphone on in the background.
document.addEventListener('pause', function () {
    if (reciteListener) {
        reciteListener.finish();
    }
}, false);
