/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act, waitFor, cleanup } from '@testing-library/react';
import React from 'react';
import { BaseViewModel } from './BaseViewModel';
import { ViewModelBuilder } from './ViewModelBuilder';

// Clean up after each test to prevent DOM elements from persisting
afterEach(() => {
  cleanup();
});

// Concrete ViewModel for testing
class CounterViewModel extends BaseViewModel {
  private _count = 0;

  get count() {
    return this._count;
  }

  increment() {
    this._count++;
    this.notifyListeners();
  }

  async initialise(): Promise<void> {
    await super.initialise();
  }
}

class AsyncViewModel extends BaseViewModel {
  data: string | null = null;

  async initialise(): Promise<void> {
    // Simulate async loading
    this.data = 'loaded';
    await super.initialise();
  }
}

describe('ViewModelBuilder Integration Tests', () => {
  describe('lifecycle', () => {
    it('should call initialise on mount', async () => {
      const initSpy = vi.fn();

      class SpyViewModel extends BaseViewModel {
        async initialise(): Promise<void> {
          initSpy();
          await super.initialise();
        }
      }

      render(
        <ViewModelBuilder
          viewModelBuilder={() => new SpyViewModel()}
          builder={(vm, isInitialised) => (
            <div data-testid="init">{isInitialised ? 'yes' : 'no'}</div>
          )}
        />
      );

      await waitFor(() => {
        expect(initSpy).toHaveBeenCalledTimes(1);
      });
    });

    it('should call dispose on unmount', () => {
      const disposeSpy = vi.fn();

      class SpyViewModel extends BaseViewModel {
        dispose(): void {
          disposeSpy();
          super.dispose();
        }
      }

      const { unmount } = render(
        <ViewModelBuilder
          viewModelBuilder={() => new SpyViewModel()}
          builder={() => <div>test</div>}
        />
      );

      expect(disposeSpy).not.toHaveBeenCalled();

      unmount();

      expect(disposeSpy).toHaveBeenCalledTimes(1);
    });

    it('should NOT call dispose when shouldDispose is false', () => {
      const disposeSpy = vi.fn();

      class SpyViewModel extends BaseViewModel {
        dispose(): void {
          disposeSpy();
          super.dispose();
        }
      }

      const { unmount } = render(
        <ViewModelBuilder
          viewModelBuilder={() => new SpyViewModel()}
          shouldDispose={false}
          builder={() => <div>test</div>}
        />
      );

      unmount();

      expect(disposeSpy).not.toHaveBeenCalled();
    });

    it('should call onDispose callback on unmount', () => {
      const onDisposeSpy = vi.fn();

      const { unmount } = render(
        <ViewModelBuilder
          viewModelBuilder={() => new CounterViewModel()}
          onDispose={onDisposeSpy}
          builder={() => <div>test</div>}
        />
      );

      unmount();

      expect(onDisposeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('state management', () => {
    it('should render with ViewModel state', () => {
      render(
        <ViewModelBuilder
          viewModelBuilder={() => new CounterViewModel()}
          builder={(vm) => <div data-testid="count">{vm.count}</div>}
        />
      );

      expect(screen.getByTestId('count').textContent).toBe('0');
    });

    it('should re-render when notifyListeners is called', async () => {
      let viewModelRef: CounterViewModel | null = null;

      render(
        <ViewModelBuilder
          viewModelBuilder={() => {
            viewModelRef = new CounterViewModel();
            return viewModelRef;
          }}
          builder={(vm) => <div data-testid="count">{vm.count}</div>}
        />
      );

      expect(screen.getByTestId('count').textContent).toBe('0');

      act(() => {
        viewModelRef!.increment();
      });

      expect(screen.getByTestId('count').textContent).toBe('1');
    });

    it('should update isInitialised after initialise completes', async () => {
      render(
        <ViewModelBuilder
          viewModelBuilder={() => new AsyncViewModel()}
          builder={(vm, isInitialised) => (
            <div data-testid="status">{isInitialised ? 'ready' : 'loading'}</div>
          )}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('status').textContent).toBe('ready');
      });
    });
  });

  describe('arguments', () => {
    it('should pass arguments to ViewModel', async () => {
      class ArgsViewModel extends BaseViewModel<{ userId: string }> {
        user: string | null = null;

        async initialise(): Promise<void> {
          this.user = `User: ${this.arguments!.userId}`;
          await super.initialise();
        }
      }

      render(
        <ViewModelBuilder
          viewModelBuilder={() => new ArgsViewModel()}
          argumentBuilder={() => ({ userId: '123' })}
          builder={(vm, isInitialised) => (
            <div data-testid="user">{isInitialised ? vm.user : 'loading'}</div>
          )}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('user').textContent).toBe('User: 123');
      });
    });
  });

  describe('child optimization', () => {
    it('should pass child to builder', () => {
      render(
        <ViewModelBuilder
          viewModelBuilder={() => new CounterViewModel()}
          child={<div data-testid="child">static child</div>}
          builder={(vm, isInitialised, child) => (
            <div>
              <div data-testid="count">{vm.count}</div>
              {child}
            </div>
          )}
        />
      );

      expect(screen.getByTestId('child').textContent).toBe('static child');
      expect(screen.getByTestId('count').textContent).toBe('0');
    });
  });
});
