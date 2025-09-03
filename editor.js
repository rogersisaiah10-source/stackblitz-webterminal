export class Editor {
  constructor(terminal) {
    this.terminal = terminal;
    this.content = '';
    this.currentFile = null;
    this.lines = [];
    this.cursorY = 0;
    this.cursorX = 0;
    this.tabSize = 2;
    this.notification = null;
    this.notificationTimeout = null;
    this.modified = false;
  }

  open(content, filename) {
    this.content = content;
    this.currentFile = filename;
    this.lines = content.split('\n');
    if (this.lines.length === 0) {
      this.lines = [''];
    }
    this.cursorY = 0;
    this.cursorX = 0;
    this.modified = false;
    this.render();
  }

  render() {
    if (!this.terminal.isEditing) return; // Don't render if we're not in edit mode
    
    this.terminal.clear();
    // Header
    const modifiedIndicator = this.modified ? ' [Modified]' : '';
    this.terminal.printHTML(`<div class="editor-header">
      <span>VIM-like Editor - ${this.currentFile || 'New Buffer'}${modifiedIndicator}</span>
      <span class="editor-info">Lines: ${this.lines.length} | Pos: ${this.cursorY + 1}:${this.cursorX + 1}</span>
    </div>`);

    // Notification
    if (this.notification) {
      this.terminal.printHTML(`<div class="editor-notification">${this.notification}</div>`);
    }

    // Content
    const displayLines = this.lines.map((line, i) => {
      const lineNumber = i + 1;
      const isCurrentLine = i === this.cursorY;
      const lineClass = isCurrentLine ? 'editor-line current-line' : 'editor-line';
      
      if (i === this.cursorY) {
        const beforeCursor = this.escapeHtml(line.slice(0, this.cursorX));
        const afterCursor = this.escapeHtml(line.slice(this.cursorX));
        
        return `<div class="${lineClass}">
          <div class="line-number">${lineNumber}</div>
          <div class="line-content">
            <span id="cursor-before">${beforeCursor || ''}</span><span class="cursor"></span><span>${afterCursor || ''}</span>
          </div>
        </div>`;
      }
      
      return `<div class="${lineClass}">
        <div class="line-number">${lineNumber}</div>
        <div class="line-content"><span>${this.escapeHtml(line) || ''}</span></div>
      </div>`;
    }).join('');
    
    this.terminal.printHTML(`<div class="editor-content">${displayLines}</div>`);

    // Footer
    this.terminal.printHTML(`<div class="editor-footer">
      <div class="editor-commands">^X Exit | ^S Save | ^O Download</div>
      <div class="editor-status">Line ${this.cursorY + 1}/${this.lines.length}, Col ${this.cursorX + 1}</div>
    </div>`);
  }

  showNotification(message) {
    this.notification = message;
    this.modified = true;
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
    }
    this.notificationTimeout = setTimeout(() => {
      this.notification = null;
      this.render();
    }, 2000);
    this.render();
  }

  handleKey(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      this.insertTab();
      return true;
    }

    if (e.ctrlKey || e.metaKey) {
      switch(e.key.toLowerCase()) {
        case 'x':
          this.exit();
          return true;
        case 's':
          this.save();
          return true;
        case 'o':
          this.download();
          return true;
      }
    } else if (e.key === 'ArrowUp') {
      this.moveCursor(-1, 0);
      return true;
    } else if (e.key === 'ArrowDown') {
      this.moveCursor(1, 0);
      return true;
    } else if (e.key === 'ArrowLeft') {
      this.moveCursor(0, -1);
      return true;
    } else if (e.key === 'ArrowRight') {
      this.moveCursor(0, 1);
      return true;
    } else if (e.key === 'Enter') {
      this.insertLine();
      return true;
    } else if (e.key === 'Backspace') {
      this.handleBackspace();
      return true;
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
      this.insertChar(e.key);
      return true;
    }
    return false;
  }

  insertTab() {
    const spaces = ' '.repeat(this.tabSize);
    const line = this.lines[this.cursorY] || '';
    const newLine = line.slice(0, this.cursorX) + spaces + line.slice(this.cursorX);
    this.lines[this.cursorY] = newLine;
    this.cursorX += this.tabSize;
    this.modified = true;
    this.render();
  }

  moveCursor(deltaY, deltaX) {
    if (deltaY !== 0) {
      this.cursorY = Math.max(0, Math.min(this.lines.length - 1, this.cursorY + deltaY));
      this.cursorX = Math.min(this.cursorX, (this.lines[this.cursorY] || '').length);
    }
    if (deltaX !== 0) {
      const line = this.lines[this.cursorY] || '';
      this.cursorX = Math.max(0, Math.min(line.length, this.cursorX + deltaX));
    }
    this.render();
  }

  insertLine() {
    const currentLine = this.lines[this.cursorY] || '';
    const beforeCursor = currentLine.slice(0, this.cursorX);
    const afterCursor = currentLine.slice(this.cursorX);
    
    this.lines[this.cursorY] = beforeCursor;
    this.lines.splice(this.cursorY + 1, 0, afterCursor);
    
    this.cursorY++;
    this.cursorX = 0;
    this.modified = true;
    this.render();
  }

  insertChar(char) {
    const line = this.lines[this.cursorY] || '';
    const newLine = line.slice(0, this.cursorX) + char + line.slice(this.cursorX);
    this.lines[this.cursorY] = newLine;
    this.cursorX++;
    this.modified = true;
    this.render();
  }

  handleBackspace() {
    if (this.cursorX > 0) {
      const line = this.lines[this.cursorY];
      this.lines[this.cursorY] = line.slice(0, this.cursorX - 1) + line.slice(this.cursorX);
      this.cursorX--;
      this.modified = true;
    } else if (this.cursorY > 0) {
      const currentLine = this.lines[this.cursorY] || '';
      const previousLine = this.lines[this.cursorY - 1] || '';
      this.cursorX = previousLine.length;
      this.lines[this.cursorY - 1] = previousLine + currentLine;
      this.lines.splice(this.cursorY, 1);
      this.cursorY--;
      this.modified = true;
    }
    this.render();
  }

  save() {
    this.content = this.lines.join('\n');
    if (this.currentFile) {
      this.terminal.fs.writeFile(this.currentFile, this.content);
      this.modified = false;
      this.showNotification(`File ${this.currentFile} saved successfully`);
    }
  }

  download() {
    const blob = new Blob([this.lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.currentFile || 'untitled.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  exit() {
    // Reset editor state
    this.content = '';
    this.currentFile = null;
    this.lines = [];
    this.cursorY = 0;
    this.cursorX = 0;
    this.notification = null;
    this.modified = false;
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
      this.notificationTimeout = null;
    }
    this.terminal.exitEditor();
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}