import React, { useRef, useEffect, useSyncExternalStore } from 'react';
import { BaseViewModel } from './BaseViewModel';

/**
 * Props for ViewModelBuilder component.
 */
export interface ViewModelBuilderProps<T extends BaseViewModel<A>, A = void> {
  /** Factory function that creates the ViewModel instance */
  viewModelBuilder: () => T;
  /** Optional argument builder function that provides arguments to the ViewModel */
  argumentBuilder?: () => A;
  /** Render function that receives the ViewModel, initialization state, and optional child */
  builder: (viewModel: T, isInitialised: boolean, child?: React.ReactNode) => React.ReactNode;
  /** Optional child that will not rebuild when notifyListeners is called */
  child?: React.ReactNode;
  /** Whether to dispose the ViewModel when the component unmounts. Default: true */
  shouldDispose?: boolean;
  /** Callback fired when the component is about to unmount */
  onDispose?: (viewModel: T) => void;
}

/**
 * Component that creates, manages, and provides a BaseViewModel to its children.
 * Rebuilds when the ViewModel calls notifyListeners().
 *
 * Mirrors Flutter's ViewModelBuilder pattern.
 *
 * @template T - The ViewModel type extending BaseViewModel<A>
 * @template A - The type of arguments passed to the ViewModel
 *
 * @example
 * ```tsx
 * class CounterViewModel extends BaseViewModel {
 *   private _count = 0;
 *   get count() { return this._count; }
 *
 *   increment() {
 *     this._count++;
 *     this.notifyListeners();
 *   }
 *
 *   async initialise(): Promise<void> {
 *     await super.initialise();
 *   }
 * }
 *
 * function CounterView() {
 *   return (
 *     <ViewModelBuilder
 *       viewModelBuilder={() => new CounterViewModel()}
 *       builder={(vm, isInitialised) => (
 *         <div>
 *           {isInitialised ? (
 *             <>
 *               <p>Count: {vm.count}</p>
 *               <button onClick={() => vm.increment()}>Increment</button>
 *             </>
 *           ) : (
 *             <p>Loading...</p>
 *           )}
 *         </div>
 *       )}
 *     />
 *   );
 * }
 * ```
 *
 * @example
 * With arguments:
 * ```tsx
 * class UserViewModel extends BaseViewModel<{ userId: string }> {
 *   user: User | null = null;
 *
 *   async initialise(): Promise<void> {
 *     this.user = await fetchUser(this.arguments!.userId);
 *     await super.initialise();
 *   }
 * }
 *
 * function UserView({ userId }: { userId: string }) {
 *   return (
 *     <ViewModelBuilder
 *       viewModelBuilder={() => new UserViewModel()}
 *       argumentBuilder={() => ({ userId })}
 *       builder={(vm, isInitialised) => (
 *         <div>
 *           {isInitialised && vm.user ? (
 *             <p>{vm.user.name}</p>
 *           ) : (
 *             <p>Loading user...</p>
 *           )}
 *         </div>
 *       )}
 *     />
 *   );
 * }
 * ```
 *
 * @example
 * With non-rebuilding child:
 * ```tsx
 * <ViewModelBuilder
 *   viewModelBuilder={() => new MyViewModel()}
 *   child={<ExpensiveStaticComponent />}
 *   builder={(vm, isInitialised, child) => (
 *     <div>
 *       <p>Dynamic content: {vm.data}</p>
 *       {child}
 *     </div>
 *   )}
 * />
 * ```
 */
export function ViewModelBuilder<T extends BaseViewModel<A>, A = void>({
  viewModelBuilder,
  argumentBuilder,
  builder,
  child,
  shouldDispose = true,
  onDispose,
}: ViewModelBuilderProps<T, A>): React.ReactElement {
  // Create the ViewModel instance (only once)
  const viewModelRef = useRef<T | null>(null);
  if (viewModelRef.current === null) {
    viewModelRef.current = viewModelBuilder();
    // Set arguments if provided
    if (argumentBuilder) {
      viewModelRef.current._setArguments(argumentBuilder());
    }
  }

  const viewModel = viewModelRef.current;

  // Subscribe to ViewModel changes using useSyncExternalStore
  useSyncExternalStore(
    viewModel._subscribe,
    viewModel._getSnapshot,
    viewModel._getSnapshot
  );

  // Handle initialization and cleanup
  // Note: Empty dependency array is intentional - matches Flutter's ViewModelBuilder behavior.
  // The ViewModel is created once and initialise() is called once on mount.
  // Changes to argumentBuilder after mount will NOT trigger re-initialization.
  // If you need to react to argument changes, handle it in the ViewModel itself.
  useEffect(() => {
    viewModel._setMounted(true);

    // Initialize the ViewModel
    viewModel.initialise();

    // Cleanup on unmount
    return () => {
      viewModel._setMounted(false);
      onDispose?.(viewModel);
      if (shouldDispose) {
        viewModel.dispose();
      }
    };
  }, []);

  return <>{builder(viewModel, viewModel.isInitialised, child)}</>;
}
