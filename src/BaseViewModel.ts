/**
 * Abstract base class for ViewModels in the MVVM pattern.
 * Provides lifecycle management and listener notification capabilities.
 *
 * Mirrors Flutter's BaseViewModel pattern with notifyListeners() for triggering rebuilds.
 *
 * @template A - The type of arguments passed to the ViewModel
 *
 * @example
 * ```tsx
 * class CounterViewModel extends BaseViewModel {
 *   private _count = 0;
 *
 *   get count() {
 *     return this._count;
 *   }
 *
 *   increment() {
 *     this._count++;
 *     this.notifyListeners();
 *   }
 *
 *   async initialise(): Promise<void> {
 *     // Load initial data
 *     await super.initialise();
 *   }
 *
 *   dispose(): void {
 *     // Cleanup
 *     super.dispose();
 *   }
 * }
 * ```
 */
export abstract class BaseViewModel<A = void> {
  private _isInitialised = false;
  private _isMounted = true;
  private _arguments: A | undefined;
  private _listeners = new Set<() => void>();
  private _version = 0;

  /**
   * Whether the ViewModel has completed initialization.
   */
  get isInitialised(): boolean {
    return this._isInitialised;
  }

  /**
   * Whether the ViewModel is currently mounted (component in DOM).
   */
  get isMounted(): boolean {
    return this._isMounted;
  }

  /**
   * Arguments passed to the ViewModel.
   */
  get arguments(): A | undefined {
    return this._arguments;
  }

  /**
   * @internal
   * Sets the arguments. Used by ViewModelBuilder during initialization.
   *
   * Note: This method uses underscore prefix to indicate it's internal API,
   * but must remain public for ViewModelBuilder access.
   * Do not call this method directly.
   */
  _setArguments(args: A | undefined): void {
    this._arguments = args;
  }

  /**
   * @internal
   * Sets the mounted state. Used by ViewModelBuilder for lifecycle management.
   *
   * Note: This method uses underscore prefix to indicate it's internal API,
   * but must remain public for ViewModelBuilder access.
   * Do not call this method directly.
   */
  _setMounted(mounted: boolean): void {
    this._isMounted = mounted;
  }

  /**
   * Initializes the ViewModel. Override this method to perform
   * async initialization logic. Always call super.initialise() LAST.
   *
   * @example
   * ```tsx
   * async initialise(): Promise<void> {
   *   await this.loadData();
   *   await super.initialise(); // Call LAST
   * }
   * ```
   */
  async initialise(): Promise<void> {
    this._isInitialised = true;
    this.notifyListeners();
  }

  /**
   * Disposes of the ViewModel. Override this method to perform
   * cleanup logic. Always call super.dispose() LAST.
   *
   * @example
   * ```tsx
   * dispose(): void {
   *   this.subscription?.unsubscribe();
   *   super.dispose(); // Call LAST
   * }
   * ```
   */
  dispose(): void {
    this._isMounted = false;
    this._listeners.clear();
  }

  /**
   * Notifies all listeners that the ViewModel state has changed,
   * triggering a rebuild of subscribed components.
   */
  notifyListeners(): void {
    if (!this._isMounted) return;
    this._version++;
    this._listeners.forEach((listener) => listener());
  }

  /**
   * @internal
   * Subscribes a listener to state changes.
   *
   * Note: This method uses underscore prefix to indicate it's internal API,
   * but must remain public because React's useSyncExternalStore requires
   * direct access to subscribe/getSnapshot functions.
   * Do not call this method directly - use ViewModelBuilder instead.
   */
  _subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /**
   * @internal
   * Gets a snapshot of the current state for useSyncExternalStore.
   *
   * Note: Returns only the version number (not full state) because
   * useSyncExternalStore triggers re-renders based on this value changing.
   * The component then accesses state via the ViewModel reference directly.
   * This approach avoids creating new objects on every call.
   */
  _getSnapshot = (): number => {
    return this._version;
  };
}
