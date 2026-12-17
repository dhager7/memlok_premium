/**
 * Picks a topic for a new custom card from MemLok's shared topic list.
 *
 * A passage that is already a stock card uses one of that card's topics. Any other passage is
 * scored against each topic: topicCues and topicPassages below, plus how often its words appear
 * in that topic's stock cards. Everything runs in the app; nothing is sent to the server.
 */

// Words and phrases that point to a topic, as regular expressions matched at the start of a word.
// "strong" cues nearly always mean the topic; "weak" cues only lean towards it.
var topicCues = {
    'Accountability': {strong: 'accountab|give (an )?account|iron sharpen|confess your (sins|faults|trespasses)|watch over (you|your souls)', weak: 'restore|rebuke|admonish'},
    'Angels': {strong: 'angel|cherub|seraph|archangel', weak: 'heavenly host'},
    'Anger': {strong: 'anger|angry|furious|fury|hot[- ]?temper|quick[- ]temper|rage\\b|slow to wrath', weak: 'wrath|temper|bitterness|hate'},
    'Associations': {strong: 'companion|bad company|evil compan|yoked|associate with|unfriendly|divisions', weak: 'friend|company|walks? with|separate'},
    'Assurance': {strong: 'assur|may know that you have|never leave you|never will i leave|neither death,? nor life|who has the son|he that hath the son', weak: 'eternal life|convinced|confident|confidence|persuaded'},
    'Bible study': {strong: 'searched the scriptures|examined the scriptures|study to|rightly divid|correctly handl|open my eyes|search the scriptures|study the scriptures', weak: 'study|scriptures?\\b|examin|your law|thy law'},
    'Comfort': {strong: 'comfort|consol', weak: 'mourn|weep|tears|brokenhearted|broken heart'},
    'Contentedness': {strong: 'content\\b|contentment|contented|do not worry|take no thought|shall not want|lack nothing|better (is )?a? ?little', weak: 'worry|satisf|anxious'},
    'Courage': {strong: 'courag|be strong|boldness|do not be afraid|be not afraid|fear not|do not fear', weak: 'afraid|bold|fear no|terrified|dismayed'},
    'Creation': {strong: 'created|creator|creation|creature|in the beginning|made the heavens|formed man|maker of heaven|knit me|wonderfully made', weak: 'formed|foundations? of the (earth|world)|stars|works of your hands|handiwork|seas?\\b'},
    'Deity': {strong: 'fullness of (the )?(deity|god)|fulness of the godhead|i and (my|the) father are one|my lord and my god|was god|son of the living god|image of the invisible|before abraham|alpha|equal with god|seen the father', weak: 'are you the christ|immanuel|emmanuel|son of god|messiah|the christ\\b'},
    'Deliverance': {strong: 'deliver (me|us|you|them|him)|delivered|deliverer|deliverance|rescue|set (you |us |me )?free|captives', weak: 'deliver|free\\b|chains|bondage|yoke'},
    'Diligence': {strong: 'diligen|sluggard|slothful|lazy|laziness|with all your might|with thy might|persever|never give up|not give up|run with|hard work|press on|press toward', weak: 'work hard|idle|labou?r|toil|effort|ant\\b|steadfast'},
    'End times': {strong: 'tribulation\\b.*(those days|great)|last days|last times|armageddon|the beast|antichrist|trumpet|day of the lord|his coming|caught up|coming (on|in|with) (the )?clouds|new heaven|lamb who|comes? like a thief|thief in the night', weak: 'coming|plagues|generation|wars\\b|seal|dragon|throne'},
    'Evangelism/lifestyle': {strong: 'let your light|light of the world|salt of the earth|ambassador|fishers of men|your good (deeds|works)|live such good|been with jesus|act toward outsiders|shine', weak: 'outsiders|example|shining|unbeliever|pagans'},
    'Evangelism/responsibility': {strong: 'preach|proclaim|gospel|good news|witnesses|make disciples|harvest|fishers of men|go into all|tell (them|others)|wins souls|winneth souls', weak: 'testify|teach|nations|declare|ashamed'},
    'Faith': {strong: 'faith\\b|by faith|unbelief', weak: 'believe|doubt|mustard'},
    'Family relations': {strong: 'wife|wives|husband|parents|your (son|child|children|father|mother|daughter)|train up|train a child|bride|married|marry|marriage|household|grandchildren|thy (father|mother|son|children)', weak: 'children|mother|daughter|family'},
    'Fasting': {strong: 'fast(ing|ed|s)?\\b(?! to)(?! together)', weak: 'sackcloth'},
    'Fool': {strong: 'fool', weak: 'mocker|scoffer|simple\\b|scorner'},
    'Forgiveness': {strong: 'forgiv|forgave|pardon|seventy|as far as the east', weak: 'trespass|blot|reconcil|no more'},
    'Gentleness': {strong: 'gentle|meek', weak: 'tender|lowly|soft'},
    "God's Faithfulness": {strong: 'god is faithful|he is faithful|lord is faithful|your faithfulness|thy faithfulness|his faithfulness|is faithful|promises? (failed|.*fulfilled)|never forsake|keeping his covenant|does not change|change not', weak: 'faithful|promise|covenant|fulfilled|same yesterday'},
    'Godliness': {strong: 'godly|godliness|be holy|holiness|holy li(fe|ves)|fruit of the spirit|imitat|transformed', weak: 'holy\\b|righteous|worthy|conform|blameless'},
    'Goodness': {strong: 'goodness|is good\\b|do good|doing good|good things?|good gift|for (the )?good', weak: 'good\\b'},
    'Grace': {strong: 'grace\\b|gracious', weak: 'free gift|favou?r|undeserv'},
    'Greed': {strong: 'greed|covet|love of money|love money|loves money|riches|get rich|be rich|wealth|possessions', weak: 'money|rich\\b|silver|gain|gold\\b'},
    'Grumbling': {strong: 'grumbl|murmur|complain|quarrel', weak: 'arguing|disput|why have you brought'},
    'Guidance': {strong: 'guid|direct (your|thy) paths?|make (your|my) paths?|paths? straight|show me (your|thy) ways|lead me|which way|way you should go|way which thou shalt go|lamp (to|unto) my', weak: 'path|leads?\\b|leadeth|counsel|steps|direct'},
    'Heaven': {strong: "mansions|many rooms|place for you|many dwelling|kingdom of heaven|new heaven|citizenship|no more (death|night)|never again will they|paradise|father's house|treasures? in heaven|god will wipe|wipe away", weak: 'heaven\\b|eternal|glory'},
    'Honesty': {strong: 'honest|liar|lying|lies\\b|do not lie|shall not lie|shalt not lie|lie to|deceit|deceiv|false (witness|testimony|weight|balance)|dishonest|speak truth|truthful|integrity', weak: 'truth|false|steal|upright'},
    'Hope': {strong: 'hope', weak: 'wait (for|on|upon)|promise|encourag|future|plans'},
    'Humility': {strong: 'humb|humil|proud|pride|arrogan|haughty|boast|lowly|who am i\\b|conceit|servant of all|take the lowest', weak: 'exalt|lift you up|least'},
    'Joy': {strong: 'joy|rejoic|glad|delight|laughter|cheerful heart|merry', weak: 'sing|happy|blessed|shout'},
    'Judging': {strong: 'do not judge|judge not|judging|pass judgment|you (who )?judge|speck|mote\\b|accept one another|judge (one another|your|another|his)|stop judging', weak: 'judge|condemn|accus'},
    'Judgment': {strong: 'judgment seat|judgement|day of judgment|after this the judgment|face judgment|eternal (fire|punishment)|lake of fire|hell\\b|judged|everlasting (fire|punishment|destruction)|book of life|winepress|gnashing', weak: 'judgment|condemn|punish|fire|perish|destroy|destruction|wages|vengeance'},
    'Kindness': {strong: "kind(ness)?\\b(?! of)|lovingkindness|hospitality|bear one another|carry each other|good samaritan|feed the hungry|clothe|one another's burdens|who is needy|compassionate", weak: 'the poor|the weak|needy|stranger|help'},
    'Love': {strong: 'love|loving|charity', weak: 'beloved|affection'},
    'Meditation': {strong: 'meditat|ponder|think (on|about) (these|such)|set your minds?|set your affection|be still,? and know|renewing of your mind', weak: 'mind\\b|minds\\b|consider|remember'},
    'Mercy': {strong: 'merc(y|ies|iful)|compassion', weak: 'pity|spare'},
    'Multiplying your ministry': {strong: 'make disciples|reliable men|faithful men|teach others|my disciples|entrust to|train(ing)? (others|them)|equip|prepare god|perfecting of the saints|hundredfold|bear(s|ing)? (much )?fruit|much fruit|two are better', weak: 'disciple|teach|build(ing)? up|imitate|fruit'},
    'Obedience': {strong: 'obey|obedien|keep (my|his|your|thy) (command|statutes|word|precepts)|do what (it|i|he) sa|doers? of the word|does the will|doeth the will|follow my decrees|disobe|rebellio', weak: 'command|statute|precept|decree|submit'},
    'Patience': {strong: 'patien|longsuffering|long[- ]suffering|wait (patiently|on the lord|for the lord|upon the lord)|slow to anger', weak: 'endur|wait\\b|persever|not (grow|be) weary'},
    'Peace': {strong: 'peace', weak: 'rest\\b|quiet|anxious|troubled|still\\b|calm'},
    'Praise': {strong: 'prais|give thanks|giving thanks|thanksgiving|bless the lord|thankful|thank you|hallelujah|magnify the lord', weak: 'sing|thanks|glorify|extol|songs?\\b|exalt'},
    'Prayer': {strong: 'pray|ask and|ask (me|for|in my name|anything|whatever|what)|intercession|interced|supplication|petition|whatever you ask|call (to|unto|on|upon) (me|him)|seek my face', weak: 'ask\\b|cry|requests?|hear me|knock'},
    'Priorities': {strong: 'seek (ye )?first|first his kingdom|first commandment|count(ed)? .*loss|consider .*loss|no other gods|one thing|redeeming the time|most of every (opportunity|time)|gain the whole world|two (masters|opinions)|love (the lord|me) more|choose (for yourselves )?this day|set your (hearts|minds|affection)', weak: 'first\\b|seek|treasure|rather than|deny himself|forsake'},
    'Prophecy': {strong: 'prophe|virgin|bethlehem|the sceptre|what is to come|revelation of', weak: 'fulfil|written|foretold|vision|shown'},
    'Protection': {strong: 'protect|refuge|fortress|shield|stronghold|strong tower|shelter|under his wings|encamp|no harm|watch(es)? over', weak: 'rock\\b|safe|hide|keep (you|thee)|shadow|guard'},
    'Purity': {strong: 'pure|purity|purif|adulter|fornicat|immoral|lust|prostitut|harlot|unclean|naked|sexual|defile|vile', weak: 'clean|flesh\\b|body|blameless|sanctif'},
    'Repentance': {strong: 'repent|turn (from|to me|to god|to the lord|back)|return to (me|the lord)|godly sorrow|broken and (a )?contrite|contrite|backslid|rend your', weak: 'confess|sorrow|turn\\b|come back'},
    'Resurrection': {strong: 'resurrect|risen|raised (him |us )?(from|up|again|to life)|rose again|he is not here|rise again|raise (him|me|us|you)|from the dead|empty tomb', weak: 'raised|tomb|third day|buried|dead\\b|grave'},
    'Salvation': {strong: 'be saved|saved\\b|salvation|savio|born again|only begotten|one and only son|no one comes to the father|no man cometh unto|no other name|knock', weak: 'save\\b|eternal life|everlasting life|perish|redeem|believes? in|new creat|justif|cross\\b'},
    'Satan': {strong: 'satan|devil|evil one|wicked one|demon|lucifer|serpent|morning star|belial|prince of (this|the)', weak: 'dragon|darkness|schemes|evil spirit|accuser'},
    'Scripture Memory': {strong: "hid(den)? (your|thy) word|hidden in my heart|hid in mine heart|on (your|their) hearts|in (your|thine|their) hearts?,? (and|impress)|word of christ dwell|words? .*remain in you|words? abide|bind them|tablet of|memor|it is written", weak: 'my heart|remember|forget|treasured'},
    'Security': {strong: 'snatch|pluck|keep (you|us) from falling|neither death,? nor life|separate us|sealed|never perish|no condemnation|hidden with christ|hid with christ|kept by the power|shielded by|guarantee', weak: 'secure|keep|never be shaken|finish|carry it on|complete'},
    'Servant': {strong: "serv(e|ant|ing|ed)\\b|servants|serves|wash(ed)? (your|one another|the disciples).*feet|slave|bondservant", weak: 'ministry|minister|help|gifts?\\b|least of these'},
    'Sin': {strong: 'sins?\\b|sinned|sinner|sinful|iniquit|transgress|gone astray|wickedness', weak: 'evil|wicked|guilt|unrighteous|trespass'},
    'Sovereignty': {strong: 'sovereign|does whatever|whatever (he|they) please|reign|no plan of yours|no purpose of yours|almighty|predestin|foreknow|appointed|works? all things|all things work|king of kings|rules over|nothing is impossible|set purpose|work(s|ed)? for the good|is anything too hard|any ?thing too hard|intended it for|meant it (un)?(for|to) good', weak: 'will of|purpose|throne|dominion|kingdom|chose|pleases|counsel|power and'},
    'Spirit': {strong: 'holy spirit|holy ghost|spirit of (god|truth|the lord|christ)|the spirit\\b|my spirit|comforter|counselor|helper', weak: 'spirit\\b|filled with'},
    'Spiritual Warfare': {strong: 'armou?r|weapons|spiritual forces|principalities|resist the devil|resist him|wrestle|struggle is not|fight the good|sword of the spirit|battle is|lord will fight|authority to|overcome|roaring lion|stronghold', weak: 'fight|battle|stand firm|war\\b|enemy|enemies|schemes|soldier|victory'},
    'Stewardship': {strong: 'steward|tith|give,? and it|cheerful giver|generous|sow(s|eth)? (sparingly|generously|bountifully)|honou?r the lord with|entrusted|treasur(y|e in heaven)|treasures? (on|upon) earth|first ?fruits|offerings|lend|borrow|debt|talents?\\b|widow', weak: 'giv(e|er|ing|eth)\\b|money|gifts?\\b|wages|means|poor'},
    'Suffering': {strong: 'suffer|afflict|persecut|trials|hardship|tribulation|tested by fire|troubles|thorn|weep|insult|painful', weak: 'trouble|endur|pain|weakness|distress|sorrow|grief|adversity|burden'},
    'Temptation': {strong: 'tempt|entice|flee (from|also|youthful)|way of escape|way out|evil desires?', weak: 'desire|lust|flee|trap|snare|flesh\\b|testing'},
    'Tongue': {strong: 'tongue|lips|talk\\b|gossip|slander|speech|mouths?\\b|careless word|idle word|gentle answer|soft answer|whisperer|talebearer|keep silent|conversation', weak: 'speak|spoken|words\\b|speaking|curse|answer'},
    'Trust': {strong: 'trust|lean not|rely|cast (all )?your (anxiety|care|cares|burden)|cast thy burden|commit (your|thy) way|whom shall i fear|do not worry|lord will fight', weak: 'confidence|afraid|worry|anxious|refuge|take heart'},
    'Wisdom': {strong: 'wisdom|wise|discern|understanding|prudent|knowledge|counsel|instruction', weak: 'insight|advice|teach|know\\b'},
    'Word': {strong: "(your|thy|his|god's|the) words?\\b|word of (god|the lord|truth|life)|scripture|god-breathed|inspiration of god|the law of the lord|grass withers|grass withereth|was the word|testimonies|every word", weak: 'your law|thy law|statutes|precepts|it is written|bread alone'},
    'Works': {strong: 'works\\b|deeds|not by works|good work|work of the lord|what (he|you) ha(s|ve) done|do it with all|observing the law|the whole law|whatever you do|whatsoever ye do|reward', weak: 'work\\b|law\\b|profit|done'},
    'Works of power': {strong: 'miracl|mighty (works|deeds)|signs|wonders|heal|blind (receive|see)|lame walk|walked on|rebuked the wind|fed the|raised the dead|leprosy|parted|drove out', weak: 'power|sick|wind|touched|mighty|wave'},
    'Worship': {strong: 'worship|bow(ed)? down|kneel|every knee|fell (down|at his feet)|holy,? holy,? holy|enter his (gates|courts)|living sacrifice|let us come before', weak: 'bow|temple|sanctuary|incense|altar|reverence|holy place|glory'}
};

// Chapters mostly about one topic, for verses whose own words say little. An entry is
// [chapter, first verse, last verse], or just the chapter number for all of it.
var topicPassages = {
    'Creation': {'Genesis': [1, 2], 'Job': [38, 39], 'Psalms': [8, 104]},
    'Love': {'1 Corinthians': [13], '1 John': [4], 'Song of Solomon': [1, 2, 3, 4, 5, 6, 7, 8]},
    'Faith': {'Hebrews': [11], 'Romans': [4]},
    'Word': {'Psalms': [119]},
    'Resurrection': {'1 Corinthians': [15], 'Matthew': [28], 'Mark': [16], 'Luke': [24], 'John': [20]},
    'Family relations': {'Ephesians': [[5, 22, 33], [6, 1, 4]], 'Proverbs': [[31, 10, 31]], '1 Peter': [[3, 1, 7]], '1 Corinthians': [7]},
    'Spiritual Warfare': {'Ephesians': [[6, 10, 18]]},
    'Tongue': {'James': [[3, 1, 12]]},
    'End times': {'Matthew': [24], 'Mark': [13], 'Revelation': [6, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19], '2 Thessalonians': [2], '2 Peter': [3]},
    'Heaven': {'Revelation': [21, 22]},
    'Worship': {'Revelation': [4], 'Psalms': [95, 96]},
    'Praise': {'Psalms': [103, 145, 146, 147, 148, 149, 150]},
    'Obedience': {'Exodus': [20], 'Deuteronomy': [5]},
    'Stewardship': {'2 Corinthians': [8, 9]},
    'Spirit': {'Romans': [8], 'John': [16], 'Acts': [2]},
    'Suffering': {'Job': [1, 2, 3], 'Isaiah': [53], '1 Peter': [4]},
    'Trust': {'Psalms': [23, 37, 62]},
    'Protection': {'Psalms': [91, 121]},
    'Repentance': {'Psalms': [51], 'Jonah': [3]},
    'Wisdom': {'Proverbs': [1, 2, 3, 4, 8]},
    'Purity': {'Proverbs': [5, 7]},
    'Fasting': {'Isaiah': [58]},
    'Prayer': {'John': [17], 'Luke': [11]}
};

// Phrases that use a cue word without meaning it, removed before topics are scored.
var topicCueNoise = /\b(i tell you the truth|good and faithful|lest|what kind of|all kinds of|this kind of|one kind of|it came to pass|holy one)\b/g;

var topicWords = null; // word counts from the stock cards, built on first use

var topicStopWords = _.keyBy(('a an the and or but of to in for on with by at from as is are was were be been being am it ' +
    'its that this these those he him his she her they them their you your yours ye thee thou thy thine i me my we us ' +
    'our who whom which what when where will shall would should can could may might do does did done has have had hath ' +
    'not no nor so if then than there here all any each every one let also into unto upon out up down over under before ' +
    'after because therefore even now yet again more most such own same very through about against between doth').split(' '));

function topicKey(topic) {
    return _.toLower(topic).replace(/[^a-z]/g, '');
}

function topicTextWords(text) {
    return _.uniq(_.map(_.filter(_.toLower(text).match(/[a-z]+/g) || [], function (word) {
        return word.length > 2 && !topicStopWords[word];
    }), function (word) {
        // Roughly treats forms of a word as one: trusts, trusted, trusteth
        return word.length < 5 ? word : word.replace(/(ness|eth|est|ing|ed|es|ly|s)$/, '').replace(/[ei]$/, '');
    }));
}

// The stock cards' topics by card id, as lists of topicKey values.
function stockCardTopics(topics) {
    var names = {};
    var cardTopics = {};
    _.forEach(topics, function (topic) {
        names[topic.id] = topicKey(topic.topic);
    });
    _.forEach(app.userSession.topicList, function (card) {
        cardTopics[parseInt(card.card_id)] = _.compact(_.map(card.topics, function (id) {
            return names[id];
        }));
    });
    return cardTopics;
}

function buildTopicWords(topics) {
    var cardTopics = stockCardTopics(topics);
    var model = {cards: [], total: 0, all: {}, topics: {}};
    _.forEach(allVersesOrig, function (verse) {
        // Before the server's list arrives, the card's own topic is all there is.
        var keys = cardTopics[parseInt(verse.id)] || [topicKey(verse.topic)];
        var words = topicTextWords(verse.scripture);
        model.cards.push({verse: verse, topics: keys});
        model.total += words.length;
        _.forEach(words, function (word) {
            model.all[word] = (model.all[word] || 0) + 1;
        });
        _.forEach(keys, function (key) {
            var topic = model.topics[key] = model.topics[key] || {total: 0, words: {}};
            topic.total += words.length;
            _.forEach(words, function (word) {
                topic.words[word] = (topic.words[word] || 0) + 1;
            });
        });
    });
    return model;
}

function samePassage(verse, other) {
    var start = parseInt(verse.verse), end = parseInt(verse.verseEnd) || start;
    var otherStart = parseInt(other.verse), otherEnd = parseInt(other.verseEnd) || otherStart;
    return verse.book === other.book && parseInt(verse.chapter) === parseInt(other.chapter) &&
        start <= otherEnd && otherStart <= end;
}

function topicCueScore(topic, text) {
    var cues = topicCues[topic];
    if (!cues) {
        return 0;
    }
    function count(cue) {
        return _.uniq(text.match(new RegExp('\\b(' + cue + ')', 'g')) || []).length;
    }
    return 6 * Math.min(count(cues.strong), 2) + 2 * Math.min(count(cues.weak), 2);
}

function topicPassageScore(topic, verse) {
    var about = _.some(_.get(topicPassages, [topic, verse.book]), function (passage) {
        return _.isArray(passage) ?
            samePassage(verse, {book: verse.book, chapter: passage[0], verse: passage[1], verseEnd: passage[2]}) :
            passage === parseInt(verse.chapter);
    });
    return about ? 5 : 0;
}

function topicWordScore(key, words) {
    var smoothing = 2000;
    var topic = topicWords.topics[key];
    if (!topic) {
        return 0;
    }
    return _.sumBy(words, function (word) {
        var usual = (topicWords.all[word] || 0) / topicWords.total;
        if (usual === 0) {
            return 0;
        }
        return Math.max(0, Math.log(((topic.words[word] || 0) / usual + smoothing) / (topic.total + smoothing)));
    });
}

// Returns the name of the best topic for the verse, or '' when nothing fits. topics is the list
// from memlokServer.getTopics; topics the user made (they carry an email) are never picked.
function suggestTopic(verse, topics) {
    var shared = _.reject(topics, 'email');
    var text = _.toLower(verse.scripture).replace(/[’`]/g, "'").replace(topicCueNoise, ' ');
    var words = topicTextWords(text);
    var stock = [];
    var best;

    if (!topicWords || topicWords.source !== app.userSession.topicList) {
        topicWords = buildTopicWords(shared);
        topicWords.source = app.userSession.topicList;
    }
    _.forEach(topicWords.cards, function (card) {
        if (samePassage(verse, card.verse)) {
            stock = _.union(stock, card.topics);
        }
    });
    if (stock.length > 0) {
        shared = _.filter(shared, function (topic) {
            return _.includes(stock, topicKey(topic.topic));
        });
    }
    best = _.maxBy(_.map(shared, function (topic) {
        return {
            topic: topic.topic,
            score: topicCueScore(topic.topic, text) + topicPassageScore(topic.topic, verse) +
                topicWordScore(topicKey(topic.topic), words)
        };
    }), 'score');
    return best && (best.score > 0 || stock.length > 0) ? best.topic : '';
}
