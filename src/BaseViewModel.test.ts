import { describe, it, expect, vi } from 'vitest';
import { BaseViewModel } from './BaseViewModel';

// Concrete implementation for testing
class TestViewModel extends BaseViewModel<{ testArg: string }> {
  public initializeCalled = false;
  public disposeCalled = false;

  async initialise(): Promise<void> {
    this.initializeCalled = true;
    await super.initialise();
  }

  dispose(): void {
    this.disposeCalled = true;
    super.dispose();
  }

  triggerRebuild(): void {
    this.notifyListeners();
  }
}

describe('BaseViewModel', () => {
  describe('initial state', () => {
    it('should have isInitialised as false initially', () => {
      const vm = new TestViewModel();
      expect(vm.isInitialised).toBe(false);
    });

    it('should have isMounted as true initially', () => {
      const vm = new TestViewModel();
      expect(vm.isMounted).toBe(true);
    });

    it('should have arguments as undefined initially', () => {
      const vm = new TestViewModel();
      expect(vm.arguments).toBeUndefined();
    });
  });

  describe('initialise', () => {
    it('should set isInitialised to true when initialise completes', async () => {
      const vm = new TestViewModel();

      await vm.initialise();

      expect(vm.isInitialised).toBe(true);
    });

    it('should notify listeners when initialise completes', async () => {
      const vm = new TestViewModel();
      const listener = vi.fn();
      vm._subscribe(listener);

      await vm.initialise();

      expect(listener).toHaveBeenCalled();
    });
  });

  describe('dispose', () => {
    it('should set isMounted to false when dispose is called', () => {
      const vm = new TestViewModel();

      vm.dispose();

      expect(vm.isMounted).toBe(false);
    });

    it('should clear all listeners when dispose is called', async () => {
      const vm = new TestViewModel();
      const listener = vi.fn();
      vm._subscribe(listener);
      await vm.initialise();

      listener.mockClear();
      vm.dispose();
      vm.triggerRebuild();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('notifyListeners', () => {
    it('should notify all subscribed listeners', () => {
      const vm = new TestViewModel();
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      vm._subscribe(listener1);
      vm._subscribe(listener2);

      vm.triggerRebuild();

      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
    });

    it('should NOT notify listeners when isMounted is false', () => {
      const vm = new TestViewModel();
      const listener = vi.fn();
      vm._subscribe(listener);
      vm._setMounted(false);

      vm.triggerRebuild();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('subscription management', () => {
    it('should allow unsubscribing', () => {
      const vm = new TestViewModel();
      const listener = vi.fn();
      const unsubscribe = vm._subscribe(listener);

      unsubscribe();
      vm.triggerRebuild();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('arguments', () => {
    it('should store arguments when set', () => {
      const vm = new TestViewModel();
      const args = { testArg: 'test value' };

      vm._setArguments(args);

      expect(vm.arguments).toEqual(args);
    });
  });

  describe('snapshot for useSyncExternalStore', () => {
    it('should return version number as snapshot', () => {
      const vm = new TestViewModel();
      const initialSnapshot = vm._getSnapshot();

      expect(typeof initialSnapshot).toBe('number');
    });

    it('should increment version on notifyListeners', () => {
      const vm = new TestViewModel();
      const initialSnapshot = vm._getSnapshot();

      vm.triggerRebuild();
      const newSnapshot = vm._getSnapshot();

      expect(newSnapshot).toBe(initialSnapshot + 1);
    });
  });
});
