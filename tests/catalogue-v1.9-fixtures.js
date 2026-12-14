// Representative v1.9 outcomes, independent of the active scorer.
const twoWay = {
    answers: {ontology:'Dualism', topology:'Pluralism', dynamics:'Rhythmic', teleology:'Teleological',
        manifestation:'Realism', divinity:'Transcendent', character:'Personal', axiology:'Conflictual'},
    expected_groups: [
        {distance:1, systems:['Deism','Zoroastrianism']},
        {distance:3, systems:["Ash'arism Occasionalism",'Cartesian Dualism','Classical Theism']},
        {distance:15, systems:['Eleatic Monism']},
    ],
};
const longestTie = {
    answers: {ontology:'Idealism', topology:'Pluralism', dynamics:'Rhythmic', teleology:'Mechanistic',
        manifestation:'Illusionism', divinity:'Immanent', character:'Ineffable', axiology:'Benevolent'},
    expected_groups: [{distance:6, systems:['Advaita Vedanta','Animism','Hermeticism','Huayan',
        'Metaphysical Pessimism','Monadology','Neoplatonism','Platonism','Pure Land Buddhism','Subjective Idealism',
        'Taoism','Theistic Vedanta','Transcendental Empiricism','Yogacara']}],
};
module.exports = {twoWay, longestTie};
