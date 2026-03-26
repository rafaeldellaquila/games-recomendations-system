import { View } from "./View.js";

export class ModelView extends View {
  #trainModelBtn = document.querySelector("#trainModelBtn");
  #playedArrow = document.querySelector("#playedArrow");
  #playedDiv = document.querySelector("#playedDiv");
  #allUsersPlayedList = document.querySelector("#allUsersPlayedList");
  #runRecommendationBtn = document.querySelector("#runRecommendationBtn");
  #onTrainModel;
  #onRunRecommendation;

  constructor() {
    super();
    this.attachEventListeners();
  }

  registerTrainModelCallback(callback) {
    this.#onTrainModel = callback;
  }
  registerRunRecommendationCallback(callback) {
    this.#onRunRecommendation = callback;
  }

  attachEventListeners() {
    this.#trainModelBtn.addEventListener("click", () => {
      this.#onTrainModel();
    });
    this.#runRecommendationBtn.addEventListener("click", () => {
      this.#onRunRecommendation();
    });

    this.#playedDiv.addEventListener("click", () => {
      const playedList = this.#allUsersPlayedList;

      const isHidden = window.getComputedStyle(playedList).display === "none";

      if (isHidden) {
        playedList.style.display = "block";
        this.#playedArrow.classList.remove("bi-chevron-down");
        this.#playedArrow.classList.add("bi-chevron-up");
      } else {
        playedList.style.display = "none";
        this.#playedArrow.classList.remove("bi-chevron-up");
        this.#playedArrow.classList.add("bi-chevron-down");
      }
    });
  }
  enableRecommendButton() {
    this.#runRecommendationBtn.disabled = false;
  }
  updateTrainingProgress(progress) {
    this.#trainModelBtn.disabled = true;
    this.#trainModelBtn.innerHTML =
      '<span class="d-flex align-items-center gap-2"><span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><span>Training...</span></span>';

    if (progress.progress === 100) {
      this.#trainModelBtn.disabled = false;
      this.#trainModelBtn.innerHTML = '<i class="bi bi-cpu"></i> Train Model';
    }
  }

  renderAllUsersPlayed(users) {
    const html = users
      .map((user) => {
        const playedHtml = user.played
          .map((play) => {
            return `<span class="badge bg-light text-dark me-1 mb-1">${play.name}</span>`;
          })
          .join("");

        return `
                <div class="user-played-summary">
                    <h6>${user.name} (Age: ${user.age})</h6>
                    <div class="played-badges">
                        ${playedHtml || '<span class="text-muted">No played games</span>'}
                    </div>
                </div>
            `;
      })
      .join("");

    this.#allUsersPlayedList.innerHTML = html;
  }
}
