import { FileSystem } from './fileSystem.js';
import { Commands } from './commands.js';
import { Editor } from './editor.js';

class Terminal {
  constructor() {
    this.terminal = document.getElementById('terminal');
    this.input = document.getElementById('cmd-input');
    this.inputLine = document.getElementById('input-line');
    this.cursor = document.querySelector('.terminal-cursor');
    this.history = [];
    this.historyIndex = -1;
    this.cursorPosition = 0;
    this.onPasswordInput = null;
    this.currentExecution = null;
    this.isExecuting = false;
    this.undoStack = [];

    this.fs = new FileSystem();
    this.commands = new Commands(this, this.fs);
    this.editor = new Editor(this);
    this.isEditing = false;

    this.setupListeners();
    this.print('Welcome to WebTerminal v1.0');
    this.print('Type "help" for available commands\n');
    this.updateCursor();
  }

  createPreviewWindow(content, filename) {
    const previewWindow = document.createElement('div');
    previewWindow.className = 'preview-window';
    previewWindow.style.top = '50%';
    previewWindow.style.left = '50%';
    previewWindow.style.transform = 'translate(-50%, -50%)';
    previewWindow.style.width = '600px';
    previewWindow.style.height = '400px';

    const header = document.createElement('div');
    header.className = 'preview-header';
    header.textContent = filename;

    const closeButton = document.createElement('button');
    closeButton.className = 'preview-close';
    closeButton.textContent = '×';
    closeButton.onclick = () => document.body.removeChild(previewWindow);
    header.appendChild(closeButton);

    const contentDiv = document.createElement('div');
    contentDiv.className = 'preview-content';

    const iframe = document.createElement('iframe');
    iframe.className = 'preview-iframe';
    iframe.srcdoc = content;
    contentDiv.appendChild(iframe);

    previewWindow.appendChild(header);
    previewWindow.appendChild(contentDiv);

    // Make the window draggable
    let isDragging = false;
    let currentX;
    let currentY;
    let initialX;
    let initialY;
    let xOffset = 0;
    let yOffset = 0;

    header.addEventListener('mousedown', (e) => {
      isDragging = true;
      initialX = e.clientX - xOffset;
      initialY = e.clientY - yOffset;
    });

    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        e.preventDefault();
        currentX = e.clientX - initialX;
        currentY = e.clientY - initialY;
        xOffset = currentX;
        yOffset = currentY;

        previewWindow.style.transform = `translate(${currentX}px, ${currentY}px)`;
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });

    document.body.appendChild(previewWindow);
  }

  updateCursor() {
    const inputRect = this.input.getBoundingClientRect();
    const inputStyle = window.getComputedStyle(this.input);
    const charWidth = parseInt(inputStyle.fontSize) * 0.6;
    
    this.cursor.style.left = `${this.cursorPosition * charWidth + 25}px`;
    this.cursor.style.top = '50%';
    this.cursor.style.transform = 'translateY(-50%)';
  }

  setupListeners() {
    document.addEventListener('keydown', async (e) => {
      // Handle Ctrl+C for both copy and interrupt
      if (e.ctrlKey && e.key === 'c') {
        if (this.isExecuting) {
          e.preventDefault();
          this.interrupt();
          return;
        } else if (window.getSelection().toString()) {
          e.preventDefault();
          try {
            await navigator.clipboard.writeText(window.getSelection().toString());
          } catch (err) {
            console.error('Failed to copy:', err);
          }
          return;
        }
      }

      // Handle Ctrl+V (paste)
      if (e.ctrlKey && e.key === 'v') {
        e.preventDefault();
        try {
          const text = await navigator.clipboard.readText();
          const currentValue = this.input.value;
          const beforeCursor = currentValue.slice(0, this.cursorPosition);
          const afterCursor = currentValue.slice(this.cursorPosition);
          
          // Save state for undo
          this.undoStack.push({
            value: this.input.value,
            cursorPosition: this.cursorPosition
          });
          
          this.input.value = beforeCursor + text + afterCursor;
          this.cursorPosition += text.length;
          this.updateCursor();
        } catch (err) {
          console.error('Failed to paste:', err);
        }
        return;
      }

      // Handle Ctrl+X (cut)
      if (e.ctrlKey && e.key === 'x') {
        if (window.getSelection().toString()) {
          e.preventDefault();
          try {
            await navigator.clipboard.writeText(window.getSelection().toString());
            const selection = window.getSelection();
            selection.deleteFromDocument();
          } catch (err) {
            console.error('Failed to cut:', err);
          }
          return;
        }
      }

      // Handle Ctrl+Z (undo)
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        if (this.undoStack.length > 0) {
          const previousState = this.undoStack.pop();
          this.input.value = previousState.value;
          this.cursorPosition = previousState.cursorPosition;
          this.updateCursor();
        }
        return;
      }

      if (this.isEditing) {
        if (this.editor.handleKey(e)) {
          e.preventDefault();
        }
        return;
      }

      if (document.activeElement !== this.input) {
        this.input.focus();
      }
    });

    this.input.addEventListener('keydown', (e) => {
      if (this.isEditing) return;

      // Save state before any change for undo
      if (!e.ctrlKey && !e.metaKey && e.key.length === 1) {
        this.undoStack.push({
          value: this.input.value,
          cursorPosition: this.cursorPosition
        });
      }

      if (e.key === 'Enter') {
        const cmd = this.input.value.trim();
        if (cmd) {
          if (this.onPasswordInput) {
            this.onPasswordInput(cmd);
          } else {
            this.print(`${this.fs.getFormattedPath()} $ ${cmd}`);
            this.commands.execute(cmd);
            this.history.push(cmd);
          }
          this.historyIndex = this.history.length;
          this.input.value = '';
          this.cursorPosition = 0;
          this.updateCursor();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.input.value = this.history[this.historyIndex];
          this.cursorPosition = this.input.value.length;
          this.updateCursor();
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.historyIndex < this.history.length - 1) {
          this.historyIndex++;
          this.input.value = this.history[this.historyIndex];
          this.cursorPosition = this.input.value.length;
        } else {
          this.historyIndex = this.history.length;
          this.input.value = '';
          this.cursorPosition = 0;
        }
        this.updateCursor();
      } else if (e.key === 'ArrowLeft') {
        this.cursorPosition = Math.max(0, this.cursorPosition - 1);
        this.updateCursor();
      } else if (e.key === 'ArrowRight') {
        this.cursorPosition = Math.min(this.input.value.length, this.cursorPosition + 1);
        this.updateCursor();
      }
    });

    // Handle all input changes
    ['input', 'keyup', 'mouseup', 'touchend', 'select', 'selectionchange'].forEach(eventType => {
      this.input.addEventListener(eventType, () => {
        this.cursorPosition = this.input.selectionStart || 0;
        this.updateCursor();
      });
    });

    // Handle mouse clicks and selections
    this.input.addEventListener('mousedown', () => {
      const updatePosition = () => {
        this.cursorPosition = this.input.selectionStart || 0;
        this.updateCursor();
      };

      // Update immediately and after a short delay to catch all cases
      updatePosition();
      setTimeout(updatePosition, 0);

      // Remove mousemove listener on mouseup
      const mouseupHandler = () => {
        document.removeEventListener('mousemove', updatePosition);
        document.removeEventListener('mouseup', mouseupHandler);
      };

      document.addEventListener('mousemove', updatePosition);
      document.addEventListener('mouseup', mouseupHandler);
    });
  }

  print(text, className = 'output') {
    const output = document.createElement('div');
    output.className = className;
    output.textContent = text;
    this.terminal.appendChild(output);
    this.terminal.scrollTop = this.terminal.scrollHeight;
  }

  printHTML(html, className = 'output') {
    const output = document.createElement('div');
    output.className = className;
    output.innerHTML = html;
    this.terminal.appendChild(output);
    this.terminal.scrollTop = this.terminal.scrollHeight;
  }

  clear() {
    this.terminal.innerHTML = '';
  }

  startEditor(content, filename) {
    this.isEditing = true;
    this.inputLine.style.display = 'none';
    this.editor.open(content, filename);
  }

  exitEditor() {
    this.isEditing = false;
    this.inputLine.style.display = 'flex';
    this.clear();
    this.print('Welcome back to terminal');
  }

  startExecution() {
    this.isExecuting = true;
    this.currentExecution = { interrupted: false };
    return this.currentExecution;
  }

  endExecution() {
    this.isExecuting = false;
    this.currentExecution = null;
  }

  interrupt() {
    if (this.currentExecution) {
      this.currentExecution.interrupted = true;
      this.print('^C', 'error');
      this.endExecution();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new Terminal();
});