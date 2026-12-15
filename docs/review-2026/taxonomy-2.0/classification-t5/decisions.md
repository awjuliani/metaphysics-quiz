# T5 · Editorial decisions

[Working catalogue](catalogue.json) · [Eleven questions](../t5.md) · [Original votes on these cases](register.md#no-leading-label)

The 44 systems have 484 placements. We retained 470 leading answers, changed one for the agreed Thomistic reading and settled the 13 previously open cases below. Each new choice appeared in at least one review. These are editorial interpretations, including some necessarily tentative applications to texts that frame their questions differently. The ballots remain unchanged.

## Scope and wording

The [Thomism and Hermeticism decision](focus/README.md) is settled. Thomism takes **Both** on Structure. Hermeticism takes **Things** under the *Poimandres* reading. No further review round is required.

The working answer for Harmony → Neither now reads **“Neither harmony nor conflict is fundamental.”** The reviewed wording assumed that both patterns actually arise. The clarification also accommodates a completely undivided reality. The two premise rejections for Eleatic Monism remain rejections in the archive. We have not recoded those votes as support.

## The thirteen calls

| System | Dimension | Answer | Editorial reading |
|---|---|---|---|
| Kashmir Shaivism | Purpose | **Both** | Read Shiva’s free creative activity as intentional and as the expression of the same consciousness at work within things. This does not require a separate designer. [Kashmiri Shaiva Philosophy](https://iep.utm.edu/kashmiri/) |
| Platonism | Purpose | **Design** | For the purpose of nature as a whole, give priority to the craftsman ordering the cosmos toward the best in the [Timaeus](https://plato.stanford.edu/entries/plato-timaeus/). The goal of an individual soul alone would not settle this question. |
| Heracliteanism | Purpose | **Neither** | Read the measures of fire and the steering of the thunderbolt as constraints on change. On this reading the process has no built-in destination. [Fragments B30 and B64](https://plato.stanford.edu/entries/heraclitus/) |
| Classical Daoism | Modality | **Both** | Treat return as an invariant feature of the Way while allowing particular events to unfold differently. This is an inference from [Dao De Jing 16, 37 and 40](https://www.gutenberg.org/files/216/216-h/216-h.htm), not an explicit doctrine of possible worlds. |
| Classical Daoism | Divinity | **Within** | Count the spirits of [chapters 39 and 60](https://www.gutenberg.org/files/216/216-h/216-h.htm) within the cosmos. Read the Dao as the way of nature without equating its priority with a separate transcendent deity. |
| Huayan | Modality | **Both** | Treat mutual dependence as indispensable while allowing different configurations of events. This extrapolates from the [rafter and building argument](https://plato.stanford.edu/entries/buddhism-huayan/). Dependence by itself does not prove contingency. |
| Metaphysical Pessimism | Modality | **Neither** | For Schopenhauer, apply necessity and possibility to the world as represented. The underlying Will lies outside that explanatory scheme. [Schopenhauer on sufficient reason](https://plato.stanford.edu/entries/schopenhauer/) |
| Transcendental Empiricism | Unity | **Neither** | Deleuze’s multiplicities precede the division into one whole or many countable things. [Gilles Deleuze on multiplicity](https://plato.stanford.edu/entries/deleuze/) |
| Gnosticism | Character | **Neither** | Give priority to the indescribable highest Spirit in the opening of the [Secret Book of John](https://pm.whdl.org/sites/default/files/resource/7387091/The%20Apocryphon%20of%20John%20-%20Frederik%20Wisse%20-%20The%20Nag%20Hammadi%20Library.pdf?language=en#page=3). The agents further down the account do not settle the character of its source. |
| Ash’arite Occasionalism | Goodness | **Both** | Follow the catalogue’s al-Ghazālī reading. Count divine goodness and his defense of the goodness of the whole arrangement. This second claim was contested within the wider tradition. [Al-Ghazālī on creation](https://plato.stanford.edu/entries/al-ghazali/) |
| Cartesian Dualism | Harmony | **Neither** | Read the coordination of mind and body as instituted by God. A perfect created whole can still have harmony as a consequence of its arrangement. [Descartes, Meditations IV and VI](https://www.earlymoderntexts.com/assets/pdfs/descartes1641.pdf) |
| Eleatic Monism | Harmony | **Neither** | On the strict reading of [Parmenides B8](https://plato.stanford.edu/entries/parmenides/), undivided Being has no distinct parts to agree or oppose one another. |
| Pure Land Buddhism | Harmony | **Neither** | Take Shinran’s formless oneness as primary. Read the compassionate activity of the vow as its expression, without inferring a basic accord among separate beings. [Notes on Essentials of Faith Alone](https://shinranworks.com/commentaries/notes-on-essentials-of-faith-alone/) |

## Uniqueness

Require a distinct eleven-answer vector for each system before export. If two readings are comparably defensible, prefer the one that preserves a meaningful distinction. If none can do so, flag the pair for review. Never invent a difference. All 946 pairs already differ on at least one settled dimension even when the thirteen calls above are ignored.

Only five pairs differ on a single question. Each shares one pole on that question, giving 95.45% similarity under mean Jaccard distance.

| Systems | Distinguishing dimension | Respective answers |
|---|---|---|
| Thomism and Hermeticism | Structure | Both / Things |
| Thomism and Evolutionary Theism | Ontology | Mind / Both |
| Evolutionary Theism and Vishishtadvaita Vedanta | Purpose | Both / Design |
| New Materialism and Scientific Materialism | Dynamics | Becoming / Both |
| Subjective Idealism and Zoroastrianism | Harmony | Harmony / Both |

Use `node focus/catalogue.js --json` to reproduce the research catalogue from the local reports. Run `node --test focus/test.js test.js register.test.js ../classification/test.js` to verify it against the saved copy and the original ballots. The public site remains on v1.9.1.
