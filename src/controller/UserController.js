export class UserController {
  #userService;
  #userView;
  #events;
  constructor({ userView, userService, events }) {
    this.#userView = userView;
    this.#userService = userService;
    this.#events = events;
  }

  static init(deps) {
    return new UserController(deps);
  }

  async renderUsers(nonTrainedUser) {
    const users = await this.#userService.getDefaultUsers();

    this.#userService.addUser(nonTrainedUser);
    const defaultAndNonTrained = [nonTrainedUser, ...users];

    this.#userView.renderUserOptions(defaultAndNonTrained);
    this.setupCallbacks();
    this.setupPlayedObserver();

    this.#events.dispatchUsersUpdated({ users: defaultAndNonTrained });
  }

  setupCallbacks() {
    this.#userView.registerUserSelectCallback(this.handleUserSelect.bind(this));
    this.#userView.registerPlayedRemoveCallback(
      this.handlePlayedRemove.bind(this),
    );
  }

  setupPlayedObserver() {
    this.#events.onPlayedAdded(async (...data) => {
      return this.handlePlayedAdded(...data);
    });
  }

  async handleUserSelect(userId) {
    const user = await this.#userService.getUserById(userId);
    this.#events.dispatchUserSelected(user);
    return this.displayUserDetails(user);
  }

  async handlePlayedAdded({ user, product }) {
    const updatedUser = await this.#userService.getUserById(user.id);
    updatedUser.played.push({
      ...product,
    });

    await this.#userService.updateUser(updatedUser);

    const lastPlayed = updatedUser.played[updatedUser.played.length - 1];
    this.#userView.addPastPlayed(lastPlayed);
    this.#events.dispatchUsersUpdated({
      users: await this.#userService.getUsers(),
    });
  }

  async handlePlayedRemove({ userId, product }) {
    const user = await this.#userService.getUserById(userId);
    const index = user.played.findIndex((item) => item.id === product.id);

    if (index !== -1) {
      user.played.splice(index, 1);
      await this.#userService.updateUser(user);

      const updatedUsers = await this.#userService.getUsers();
      this.#events.dispatchUsersUpdated({ users: updatedUsers });
    }
  }

  async displayUserDetails(user) {
    this.#userView.renderUserDetails(user);
    this.#userView.renderPastPlayed(user.played);
  }

  getSelectedUserId() {
    return this.#userView.getSelectedUserId();
  }
}
