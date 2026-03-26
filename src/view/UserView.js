import { View } from "./View.js";

export class UserView extends View {
  #userSelect = document.querySelector("#userSelect");
  #userAge = document.querySelector("#userAge");
  #pastPlayedList = document.querySelector("#pastPlayedList");

  #playedTemplate;
  #onUserSelect;
  #onPlayedRemove;
  #pastPlayedElements = [];

  constructor() {
    super();
    this.init();
  }

  async init() {
    this.#playedTemplate = await this.loadTemplate(
      "./src/view/templates/past-played.html",
    );
    this.attachUserSelectListener();
  }

  registerUserSelectCallback(callback) {
    this.#onUserSelect = callback;
  }

  registerPlayedRemoveCallback(callback) {
    this.#onPlayedRemove = callback;
  }

  renderUserOptions(users) {
    const options = users
      .map((user) => {
        return `<option value="${user.id}">${user.name}</option>`;
      })
      .join("");

    this.#userSelect.innerHTML += options;
  }

  renderUserDetails(user) {
    this.#userAge.value = user.age;
  }

  renderPastPlayed(pastPlayed) {
    if (!this.#playedTemplate) return;

    if (!pastPlayed || pastPlayed.length === 0) {
      this.#pastPlayedList.innerHTML = "<p>No past played games found.</p>";
      return;
    }

    const html = pastPlayed
      .map((product) => {
        return this.replaceTemplate(this.#playedTemplate, {
          ...product,
          product: JSON.stringify(product),
        });
      })
      .join("");

    this.#pastPlayedList.innerHTML = html;
    this.attachPlayedClickHandlers();
  }

  addPastPlayed(product) {
    if (this.#pastPlayedList.innerHTML.includes("No past played games found")) {
      this.#pastPlayedList.innerHTML = "";
    }

    const playedHtml = this.replaceTemplate(this.#playedTemplate, {
      ...product,
      product: JSON.stringify(product),
    });

    this.#pastPlayedList.insertAdjacentHTML("afterbegin", playedHtml);

    const newPlayed =
      this.#pastPlayedList.firstElementChild.querySelector(".past-played");
    newPlayed.classList.add("past-played-highlight");

    setTimeout(() => {
      newPlayed.classList.remove("past-played-highlight");
    }, 1000);

    this.attachPlayedClickHandlers();
  }

  attachUserSelectListener() {
    this.#userSelect.addEventListener("change", (event) => {
      const userId = event.target.value ? Number(event.target.value) : null;

      if (userId) {
        if (this.#onUserSelect) {
          this.#onUserSelect(userId);
        }
      } else {
        this.#userAge.value = "";
        this.#pastPlayedList.innerHTML = "";
      }
    });
  }

  attachPlayedClickHandlers() {
    this.#pastPlayedElements = [];

    const playedElements = document.querySelectorAll(".past-played");

    playedElements.forEach((playedElement) => {
      this.#pastPlayedElements.push(playedElement);

      playedElement.onclick = (event) => {
        const product = JSON.parse(playedElement.dataset.product);
        const userId = this.getSelectedUserId();
        const element = playedElement.closest(".col-md-6");

        this.#onPlayedRemove({ element, userId, product });

        element.style.transition = "opacity 0.5s ease";
        element.style.opacity = "0";

        setTimeout(() => {
          element.remove();

          if (document.querySelectorAll(".past-played").length === 0) {
            this.renderPastPlayed([]);
          }
        }, 500);
      };
    });
  }

  getSelectedUserId() {
    return this.#userSelect.value ? Number(this.#userSelect.value) : null;
  }
}
