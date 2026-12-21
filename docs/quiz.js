"use strict";

// Attempts live only in this tab. No chosen option or score is part of a
// view, link or browser preference. Reopening a chapter resumes its attempt.
const journeyQuiz = (() => {
  const box = journeyDialog("quiz", "quizDialog"), { main, dialog } = box,
    sessions = new Map();
  let story, attempt, serial = 0;
  function heading() {
    box.heading(t("Journey quiz"), "Back to journey", () => dialog.close());
  }
  function reset() {
    const stops = new Set(story.steps.map((s) => s.id));
    attempt = { list: questions.filter((q) => stops.has(q.step)), index: 0, choices: [] };
    sessions.set(story.id, attempt);
  }
  function score() {
    const { list, choices } = attempt;
    return choices.filter((value, i) => list[i].answer === value).length;
  }
  function revisit(q) {
    dialog.close();
    journeys.open(q.step);
  }
  function summary() {
    const { list, choices } = attempt;
    main.innerHTML = `<p class="meta">${esc(localText(story.title))}</p>
      <h3 id="quizScore" tabindex="-1">${esc(t("Score · {0} of {1}", score(), list.length))}</h3>
      <p>${t("Revisit a stop to read its account and sources.")}</p><div id="quizReview"></div>
      <div class="quizActions"><button id="quizEnd">${t("Back to journey")}</button>
      <button class="action" id="quizRetry">${t("Try again")}</button></div>`;
    for (const [i, q] of list.entries()) {
      const e = livingEvents.get(q.step), item = document.createElement("button");
      item.innerHTML = `<small>${t(choices[i] === q.answer ? "Correct" : "Incorrect")}</small>
        <span>${esc(date(e.y))} · ${esc(eventGuide.title(e))}</span>`;
      item.onclick = () => revisit(q);
      $("quizReview").append(item);
    }
    $("quizRetry").onclick = () => { reset(); render(true); };
    $("quizEnd").onclick = () => dialog.close();
  }
  function feedback(q, chosen) {
    const correct = chosen === q.answer, info = $("quizFeedback"), e = livingEvents.get(q.step);
    const options = $("quizOptions").querySelectorAll("button");
    for (const [i, item] of options.entries()) {
      item.disabled = true;
      if (i === chosen) item.classList.add("chosen");
      if (i === q.answer || i === chosen) {
        const state = document.createElement("span");
        state.textContent = t(i === q.answer ? "Correct" : "Incorrect");
        item.append(state);
      }
    }
    info.hidden = false;
    const summary = correct ? t("Correct") + " · " + localText(q.options[q.answer]) :
      t("Incorrect. The correct answer is “{0}”.", localText(q.options[q.answer]));
    info.innerHTML = `<strong>${esc(summary)}</strong>
      <p>${esc(localText(q.explanation))}</p>`;
    $("quizActions").hidden = false;
    $("quizSource").textContent = t("Read the stop · {0}", date(e.y));
    $("quizSource").onclick = () => revisit(q);
    $("quizNext").textContent = t(attempt.index + 1 === attempt.list.length ? "See score" : "Next question");
    $("quizNext").onclick = () => {
      if (attempt.list[attempt.index] !== q) return;
      attempt.index++;
      render(true);
    };
  }
  function question() {
    const { list, index, choices } = attempt, q = list[index];
    main.innerHTML = `<p class="meta">${esc(localText(story.title))}</p>
      <small>${esc(t("Question {0} of {1}", index + 1, list.length))}</small>
      <h3 id="quizPrompt" tabindex="-1">${esc(localText(q.prompt))}</h3>
      <div id="quizOptions" role="group" aria-labelledby="quizPrompt"></div>
      <div id="quizFeedback" role="status" tabindex="-1" hidden></div>
      <div id="quizActions" class="quizActions" hidden><button id="quizSource"></button>
      <button class="action" id="quizNext"></button></div>`;
    for (const [i, labels] of q.options.entries()) {
      const button = document.createElement("button");
      button.dataset.option = i;
      button.innerHTML = `<b aria-hidden="true">${i + 1}</b><span>${esc(localText(labels))}</span>`;
      button.onclick = () => {
        if (choices.length !== index || attempt.list[index] !== q) return;
        choices.push(i);
        feedback(q, i);
        $("quizFeedback").focus({ preventScroll: true });
        $("quizActions").scrollIntoView({ block: "nearest" });
        $("quizFeedback").scrollIntoView({ block: "nearest" });
      };
      $("quizOptions").append(button);
    }
    if (choices.length > index) feedback(q, choices[index]);
  }
  function render(focus) {
    const done = attempt.index === attempt.list.length;
    if (done) summary();
    else question();
    if (focus) {
      dialog.scrollTop = 0;
      $(done ? "quizScore" : "quizPrompt").focus({ preventScroll: true });
    }
  }
  async function open(s) {
    story = s;
    const ticket = ++serial;
    attempt = undefined;
    heading();
    box.loading();
    box.open();
    try { await livingData.load("questions"); }
    catch {
      if (dialog.open && ticket === serial) box.failed("quizRetryLoad", () => open(s));
      return;
    }
    if (!dialog.open || ticket !== serial) return;
    attempt = sessions.get(s.id);
    if (!attempt) reset();
    render(true);
  }
  document.addEventListener("atlas-language", () => {
    if (!dialog.open) return;
    heading();
    if (attempt) render(false);
    else if ($("quizRetryLoad")) box.failed("quizRetryLoad", () => open(story));
    else box.loading();
  });
  return { open };
})();
