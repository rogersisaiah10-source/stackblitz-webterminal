export class Commands {
  constructor(terminal, fileSystem) {
    this.terminal = terminal;
    this.fs = fileSystem;
    this.sudoMode = false;
    this.sudoPassword = '1234';
    this.pyodide = null;
    
    this.commandList = {
      help: () => this.showHelp(),
      clear: () => this.terminal.clear(),
      echo: (args) => this.terminal.print(args.join(' ')),
      pwd: () => this.pwd(),
      date: () => this.terminal.print(new Date().toString()),
      ls: () => this.ls(),
      cd: (args) => this.cd(args[0]),
      nano: (args) => this.nano(args[0]),
      cat: (args) => this.cat(args[0]),
      touch: (args) => this.touch(args[0]),
      rm: (args) => this.rm(args),
      mv: (args) => this.mv(args),
      sudo: (args) => this.sudo(args),
      js: (args) => this.executeJavaScript(args),
      compile: (args) => this.compileJavaScript(args),
      python3: (args) => this.executePython(args),
      pip: (args) => this.pip(args),
      sl: () => this.steamLocomotive(),
      cowsay: (args) => this.cowsay(args),
      html: (args) => this.html(args),
      pipes: () => this.pipes()
    };
  }

  html(args) {
    if (args.length === 0) {
      this.terminal.print('Usage: html <filename.html> or html preview <filename.html>', 'error');
      return;
    }

    if (args[0] === 'preview') {
      const filename = args[1];
      if (!filename) {
        this.terminal.print('Usage: html preview <filename.html>', 'error');
        return;
      }

      const content = this.fs.readFile(filename);
      if (content === null) {
        this.terminal.print(`html: ${filename}: No such file`, 'error');
        return;
      }

      this.terminal.createPreviewWindow(content, filename);
    } else {
      const filename = args[0];
      this.nano(filename);
    }
  }

  cowsay(args) {
    if (args.length === 0) {
      this.terminal.print('Usage: cowsay <message>', 'error');
      return;
    }

    const message = args.join(' ');
    const messageLength = message.length;
    const border = '-'.repeat(messageLength + 2);

    const cow = `
     \\   ^__^
      \\  (oo)\\_______
         (__)\\       )\\/\\
             ||----w |
             ||     ||`;

    this.terminal.print(` ${border}
< ${message} >
 ${border}${cow}`);
  }

  steamLocomotive() {
    const frames = [
      `
      ====        ________                ___________
  _D _|  |_______/        \\__I_I_____===__|_________/
   |(_)---  |   H\\________/ |   |        =|___ ___/
   /     |  |   H  |  |     |   |         ||_| |
  |      |  |   H  |__--------------------| [___] |
  | ________|___H__/__|_____/[][]~\\_______|       |
  |/ |   |-----------I_____I [][] []  D   |=======|__
__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ __________|       |__
 |/-=|___|=    ||    ||    ||    |  __  |  |     ||
  \\_/      \\O=====O=====O=====O_/  /o--| /o--||  |
          \\__/  \\__/  \\__/  \\__/  \\__/  \\__/  \\__/
`,
      `
      ====        ________                ___________
  _D _|  |_______/        \\__I_I_____===__|_________/
   |(_)---  |   H\\________/ |   |        =|___ ___/
   /     |  |   H  |  |     |   |         ||_| |
  |      |  |   H  |__--------------------| [___] |
  | ________|___H__/__|_____/[][]~\\_______|       |
  |/ |   |-----------I_____I [][] []  D   |=======|__
__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ __________|       |__
 |/-=|___|=    ||    ||    ||    |  __  |  |     ||
  \\_/      O=====O=====O=====O_/  /o--| /o--||  |
         \\__/  \\__/  \\__/  \\__/  \\__/  \\__/  \\__/
`,
      `
      ====        ________                ___________
  _D _|  |_______/        \\__I_I_____===__|_________/
   |(_)---  |   H\\________/ |   |        =|___ ___/
   /     |  |   H  |  |     |   |         ||_| |
  |      |  |   H  |__--------------------| [___] |
  | ________|___H__/__|_____/[][]~\\_______|       |
  |/ |   |-----------I_____I [][] []  D   |=======|__
__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ __________|       |__
 |/-=|___|=O=====O=====O=====O   |  __  |  |     ||
  \\_/      \\__/  \\__/  \\__/  \\__/  /o--| /o--||  |
                                  \\__/  \\__/  \\__/
`
    ];

    let frameIndex = 0;
    const execution = this.terminal.startExecution();
    
    const animate = () => {
      if (execution.interrupted) {
        this.terminal.endExecution();
        return;
      }

      this.terminal.clear();
      this.terminal.print(frames[frameIndex]);
      frameIndex = (frameIndex + 1) % frames.length;
      
      setTimeout(animate, 200);
    };

    animate();
  }

  execute(cmdLine) {
    const [cmd, ...args] = cmdLine.split(' ');
    
    if (this.commandList[cmd]) {
      this.commandList[cmd](args);
    } else {
      this.terminal.print(`Command not found: ${cmd}`, 'error');
    }
  }

  pipes() {
    const execution = this.terminal.startExecution();
    this.terminal.clear();
    
    // Terminal dimensions (approximate)
    const width = 80;
    const height = 24;
    
    // Pipe characters
    const chars = {
      horizontal: '═',
      vertical: '║',
      topLeft: '⌜',
      topRight: '⌝',
      bottomLeft: '⌞',
      bottomRight: '⌟',
      cross: '╬',
      teeUp: '╩',
      teeDown: '╦',
      teeLeft: '╣',
      teeRight: '╠'
    };
    
    // Colors for pipes
    const colors = ['cyan', 'white', 'warning', 'error'];
    
    // Grid to track what's drawn
    const grid = Array(height).fill().map(() => Array(width).fill(' '));
    const colorGrid = Array(height).fill().map(() => Array(width).fill('white'));
    
    // Active pipes
    const pipes = [];
    
    // Directions: 0=right, 1=down, 2=left, 3=up
    const directions = [
      { dx: 1, dy: 0 },   // right
      { dx: 0, dy: 1 },   // down
      { dx: -1, dy: 0 },  // left
      { dx: 0, dy: -1 }   // up
    ];
    
    // Create initial pipes
    for (let i = 0; i < 3; i++) {
      pipes.push({
        x: Math.floor(Math.random() * width),
        y: Math.floor(Math.random() * height),
        direction: Math.floor(Math.random() * 4),
        color: colors[Math.floor(Math.random() * colors.length)],
        length: 0
      });
    }
    
    const getChar = (x, y, newDir, oldChar) => {
      if (oldChar === ' ') {
        return newDir % 2 === 0 ? chars.horizontal : chars.vertical;
      }
      
      // Handle intersections and turns
      const isHorizontal = oldChar === chars.horizontal;
      const isVertical = oldChar === chars.vertical;
      
      if (newDir % 2 === 0) { // new is horizontal
        if (isVertical) return chars.cross;
        return chars.horizontal;
      } else { // new is vertical
        if (isHorizontal) return chars.cross;
        return chars.vertical;
      }
    };
    
    const render = () => {
      if (execution.interrupted) {
        this.terminal.endExecution();
        return;
      }
      
      // Move pipes
      for (let i = pipes.length - 1; i >= 0; i--) {
        const pipe = pipes[i];
        const dir = directions[pipe.direction];
        
        // Draw current position
        if (pipe.x >= 0 && pipe.x < width && pipe.y >= 0 && pipe.y < height) {
          const oldChar = grid[pipe.y][pipe.x];
          grid[pipe.y][pipe.x] = getChar(pipe.x, pipe.y, pipe.direction, oldChar);
          colorGrid[pipe.y][pipe.x] = pipe.color;
        }
        
        // Move pipe
        pipe.x += dir.dx;
        pipe.y += dir.dy;
        pipe.length++;
        
        // Random direction change
        if (Math.random() < 0.1) {
          pipe.direction = Math.floor(Math.random() * 4);
        }
        
        // Remove pipe if it goes off screen or gets too long
        if (pipe.x < 0 || pipe.x >= width || pipe.y < 0 || pipe.y >= height || pipe.length > 50) {
          pipes.splice(i, 1);
        }
      }
      
      // Add new pipes occasionally
      if (pipes.length < 5 && Math.random() < 0.3) {
        pipes.push({
          x: Math.floor(Math.random() * width),
          y: Math.floor(Math.random() * height),
          direction: Math.floor(Math.random() * 4),
          color: colors[Math.floor(Math.random() * colors.length)],
          length: 0
        });
      }
      
      // Render grid
      this.terminal.clear();
      this.terminal.printHTML('<div style="font-family: monospace; line-height: 1.0; white-space: pre; letter-spacing: 0;">');
      
      for (let y = 0; y < height; y++) {
        let line = '';
        for (let x = 0; x < width; x++) {
          const char = grid[y][x];
          const color = colorGrid[y][x];
          line += `<span class="${color}">${char}</span>`;
        }
        this.terminal.printHTML(line);
      }
      
      this.terminal.printHTML('</div>');
      this.terminal.printHTML('<div style="text-align: center; margin-top: 10px; color: #666;">Press Ctrl+C to exit</div>');
      
      setTimeout(render, 150);
    };
    
    render();
  }

  showHelp() {
    this.terminal.print(`
Available commands:
  help    - Show this help message
  clear   - Clear the terminal
  echo    - Print the given arguments
  pwd     - Print working directory
  date    - Show current date and time
  ls      - List directory contents
  cd      - Change directory
  nano    - Text editor
  cat     - Display file contents
  touch   - Create a new file
  rm      - Remove files or directories
  mv      - Move or rename files and directories
  sudo    - Execute command as superuser
  js      - Execute JavaScript code or run .js files
  compile - Compile and optimize JavaScript files
  python3 - Execute Python 3 code or run .py files
  pip     - Python package installer
  sl      - Steam Locomotive!
  cowsay  - Make a cow say something
  html    - Create or preview HTML files
  pipes   - 2D ASCII pipes screensaver
    `);
  }

  async pip(args) {
    if (args.length < 2) {
      this.terminal.print('Usage: pip install <package_name>\n       pip uninstall <package_name>\n       pip list', 'error');
      return;
    }

    const [command, ...rest] = args;

    try {
      await this.initPyodide();

      switch (command) {
        case 'install':
          const packageName = rest[0];
          this.terminal.print(`Collecting ${packageName}...`);
          
          try {
            await this.pyodide.loadPackage(packageName);
            this.terminal.print(`Successfully installed ${packageName}`);
          } catch (error) {
            this.terminal.print(`Error installing ${packageName}: ${error.message}`, 'error');
          }
          break;

        case 'uninstall':
          const pkgToUninstall = rest[0];
          if (!this.pyodide.loadedPackages[pkgToUninstall]) {
            this.terminal.print(`Package ${pkgToUninstall} is not installed`, 'error');
            return;
          }
          
          try {
            // Remove the package from Python's sys.modules
            await this.pyodide.runPythonAsync(`
              import sys
              package_name = "${pkgToUninstall}"
              modules_to_remove = [mod for mod in sys.modules if mod.startswith(package_name)]
              for mod in modules_to_remove:
                  del sys.modules[mod]
            `);
            
            // Remove from Pyodide's loaded packages
            delete this.pyodide.loadedPackages[pkgToUninstall];
            this.terminal.print(`Successfully uninstalled ${pkgToUninstall}`);
          } catch (error) {
            this.terminal.print(`Error uninstalling ${pkgToUninstall}: ${error.message}`, 'error');
          }
          break;

        case 'list':
          const loadedPackages = this.pyodide.loadedPackages;
          if (Object.keys(loadedPackages).length === 0) {
            this.terminal.print('No packages installed');
          } else {
            this.terminal.print('Installed packages:');
            for (const [pkg, version] of Object.entries(loadedPackages)) {
              this.terminal.print(`${pkg} (${version})`);
            }
          }
          break;

        default:
          this.terminal.print(`Unknown pip command: ${command}`, 'error');
          this.terminal.print('Usage: pip install <package_name>\n       pip uninstall <package_name>\n       pip list', 'error');
      }
    } catch (error) {
      this.terminal.print('Pip command failed: ' + error.message, 'error');
    }
  }

  async initPyodide() {
    if (this.pyodide) return;

    this.terminal.print('Initializing Python environment...');
    
    try {
      // Load Pyodide
      await import("https://cdn.jsdelivr.net/pyodide/v0.23.4/full/pyodide.js");
      this.pyodide = await loadPyodide({
        stdout: (text) => this.terminal.print(text),
        stderr: (text) => this.terminal.print(text, 'error')
      });
      
      // Set up custom print function
      await this.pyodide.runPythonAsync(`
        import sys
        from js import console
        def custom_print(*args, **kwargs):
            # Convert all arguments to strings
            str_args = [str(arg) for arg in args]
            # Join with spaces and print
            console.log(" ".join(str_args))
        sys.displayhook = custom_print
      `);
      
    } catch (error) {
      this.terminal.print('Failed to initialize Python environment: ' + error.message, 'error');
      throw error;
    }
  }

  async executePython(args) {
    if (args.length === 0) {
      this.terminal.print('python3: no code or file provided', 'error');
      return;
    }

    // Check if sudo is required for file execution
    const firstArg = args[0];
    if (firstArg.endsWith('.py') && !this.sudoMode) {
      this.terminal.print('python3: Permission denied. Try using sudo.', 'error');
      return;
    }

    try {
      await this.initPyodide();

      // Check if the first argument is a file
      if (firstArg.endsWith('.py')) {
        const content = this.fs.readFile(firstArg);
        if (content === null) {
          this.terminal.print(`python3: cannot open '${firstArg}': No such file`, 'error');
          return;
        }

        try {
          await this.pyodide.runPythonAsync(content);
        } catch (error) {
          this.terminal.print(error.message, 'error');
        }
      } else {
        // Direct code execution
        const code = args.join(' ');
        try {
          await this.pyodide.runPythonAsync(code);
        } catch (error) {
          this.terminal.print(error.message, 'error');
        }
      }
    } catch (error) {
      this.terminal.print('Python execution error: ' + error.message, 'error');
    }
  }

  async compileJavaScript(args) {
    if (args.length < 1) {
      this.terminal.print('compile: missing input file\nUsage: compile input.js [output.js]', 'error');
      return;
    }

    // Check if sudo is required for file compilation
    if (!this.sudoMode) {
      this.terminal.print('compile: Permission denied. Try using sudo.', 'error');
      return;
    }

    const inputFile = args[0];
    const outputFile = args[1] || inputFile.replace('.js', '.min.js');

    // Check if input file exists
    const sourceCode = this.fs.readFile(inputFile);
    if (sourceCode === null) {
      this.terminal.print(`compile: cannot open '${inputFile}': No such file`, 'error');
      return;
    }

    try {
      // Simple minification without external dependencies
      let minifiedCode = sourceCode
        // Remove single-line comments
        .replace(/\/\/.*$/gm, '')
        // Remove multi-line comments
        .replace(/\/\*[\s\S]*?\*\//g, '')
        // Remove extra whitespace
        .replace(/\s+/g, ' ')
        // Remove whitespace around operators and punctuation
        .replace(/\s*([{}();,=+\-*/<>!&|])\s*/g, '$1')
        // Remove leading/trailing whitespace
        .trim();

      // Write the compiled code
      this.fs.writeFile(outputFile, minifiedCode);
      
      const savings = ((1 - (minifiedCode.length / sourceCode.length)) * 100).toFixed(1);
      this.terminal.print(`Successfully compiled ${inputFile} → ${outputFile}`);
      this.terminal.print(`Original size: ${sourceCode.length} bytes`);
      this.terminal.print(`Compiled size: ${minifiedCode.length} bytes`);
      this.terminal.print(`Size reduction: ${savings}%`);

    } catch (error) {
      this.terminal.print(`Compilation error: ${error.message}`, 'error');
    }
  }

  executeJavaScript(args) {
    if (args.length === 0) {
      this.terminal.print('js: no code or file provided', 'error');
      return;
    }

    // Check if sudo is required for file execution
    const firstArg = args[0];
    if (firstArg.endsWith('.js') && !this.sudoMode) {
      this.terminal.print('js: Permission denied. Try using sudo.', 'error');
      return;
    }

    const execution = this.terminal.startExecution();

    // Create a custom console object that prints to the terminal
    const terminalConsole = {
      log: (...args) => {
        if (execution.interrupted) return;
        const formattedArgs = args.map(arg => {
          if (arg === undefined) return 'undefined';
          if (arg === null) return 'null';
          if (typeof arg === 'object') {
            try {
              return JSON.stringify(arg, null, 2);
            } catch (e) {
              return arg.toString();
            }
          }
          return String(arg);
        });
        this.terminal.print(formattedArgs.join(' '));
      },
      error: (...args) => {
        if (execution.interrupted) return;
        const formattedArgs = args.map(arg => {
          if (arg === undefined) return 'undefined';
          if (arg === null) return 'null';
          if (typeof arg === 'object') {
            try {
              return JSON.stringify(arg, null, 2);
            } catch (e) {
              return arg.toString();
            }
          }
          return String(arg);
        });
        this.terminal.print(formattedArgs.join(' '), 'error');
      },
      warn: (...args) => {
        if (execution.interrupted) return;
        const formattedArgs = args.map(arg => {
          if (arg === undefined) return 'undefined';
          if (arg === null) return 'null';
          if (typeof arg === 'object') {
            try {
              return JSON.stringify(arg, null, 2);
            } catch (e) {
              return arg.toString();
            }
          }
          return String(arg);
        });
        this.terminal.print(formattedArgs.join(' '), 'warning');
      }
    };

    try {
      // Check if the first argument is a file
      if (firstArg.endsWith('.js')) {
        const content = this.fs.readFile(firstArg);
        if (content === null) {
          this.terminal.print(`js: cannot open '${firstArg}': No such file`, 'error');
          return;
        }

        // Create a sandbox environment with our custom console
        const sandbox = {
          console: terminalConsole,
          setTimeout: (fn, ms) => {
            if (execution.interrupted) return;
            return setTimeout(() => {
              if (!execution.interrupted) fn();
            }, ms);
          },
          clearTimeout,
          setInterval: (fn, ms) => {
            if (execution.interrupted) return;
            return setInterval(() => {
              if (!execution.interrupted) fn();
            }, ms);
          },
          clearInterval,
          Date,
          Math,
          JSON,
          String,
          Number,
          Boolean,
          Array,
          Object,
          Error
        };

        // Create a function with the sandbox context
        const runCode = new Function(...Object.keys(sandbox), content);
        
        // Run the code with the sandbox
        const result = runCode(...Object.values(sandbox));
        
        if (result !== undefined && !execution.interrupted) {
          terminalConsole.log(result);
        }
      } else {
        // Direct code execution
        const code = args.join(' ');
        // Override global console temporarily
        const originalConsole = globalThis.console;
        globalThis.console = terminalConsole;
        
        const result = eval(code);
        
        // Restore original console
        globalThis.console = originalConsole;
        
        if (result !== undefined && !execution.interrupted) {
          terminalConsole.log(result);
        }
      }
    } catch (error) {
      if (!execution.interrupted) {
        terminalConsole.error(`Error: ${error.message}`);
      }
    } finally {
      this.terminal.endExecution();
    }
  }

  pwd() {
    this.terminal.print(this.fs.getFormattedPath());
  }

  ls() {
    const items = this.fs.ls();
    if (items.length === 0) {
      this.terminal.print('(empty directory)');
      return;
    }

    const output = items.map(item => {
      const color = item.type === 'dir' ? 'cyan' : 'white';
      const name = item.type === 'dir' ? item.name + '/' : item.name;
      return `<span class="${color}">${name}</span>`;
    }).join('  ');

    this.terminal.printHTML(output);
  }

  cd(path) {
    if (!path) {
      this.fs.cd('/home/user');
      return;
    }

    // Handle ~ as /home/user
    if (path === '~' || path.startsWith('~/')) {
      path = path === '~' ? '/home/user' : '/home/user' + path.slice(1);
    }

    // Check if trying to access root directory without sudo
    if (!this.sudoMode && (path === '/' || (path.startsWith('/') && !path.startsWith('/home')))) {
      this.terminal.print('cd: Permission denied. Try using sudo.', 'error');
      return;
    }

    if (!this.fs.cd(path)) {
      this.terminal.print(`cd: no such directory: ${path}`, 'error');
    }
  }

  nano(filename) {
    if (!filename) {
      this.terminal.print('nano: no file specified', 'error');
      return;
    }

    const content = this.fs.readFile(filename) || '';
    this.terminal.startEditor(content, filename);
  }

  cat(filename) {
    if (!filename) {
      this.terminal.print('cat: no file specified', 'error');
      return;
    }

    const content = this.fs.readFile(filename);
    if (content === null) {
      this.terminal.print(`cat: ${filename}: No such file`, 'error');
      return;
    }

    this.terminal.print(content);
  }

  touch(filename) {
    if (!filename) {
      this.terminal.print('touch: missing file operand', 'error');
      return;
    }

    this.fs.writeFile(filename, '');
  }

  mv(args) {
    if (args.length !== 2) {
      this.terminal.print('mv: missing file operand\nUsage: mv SOURCE DEST', 'error');
      return;
    }

    const [source, dest] = args;

    if (!this.fs.exists(source)) {
      this.terminal.print(`mv: cannot stat '${source}': No such file or directory`, 'error');
      return;
    }

    if (!this.sudoMode && (source.startsWith('/') || dest.startsWith('/'))) {
      this.terminal.print('mv: Permission denied. Try using sudo.', 'error');
      return;
    }

    if (!this.fs.move(source, dest)) {
      this.terminal.print(`mv: cannot move '${source}' to '${dest}'`, 'error');
    }
  }

  rm(args) {
    if (args.length === 0) {
      this.terminal.print('rm: missing operand', 'error');
      return;
    }

    const recursive = args[0] === '-r';
    const target = recursive ? args[1] : args[0];

    if (!target) {
      this.terminal.print('rm: missing operand', 'error');
      return;
    }

    if (!this.fs.exists(target)) {
      this.terminal.print(`rm: cannot remove '${target}': No such file or directory`, 'error');
      return;
    }

    const isDirectory = this.fs.isDirectory(target);
    if (isDirectory && !recursive) {
      this.terminal.print(`rm: cannot remove '${target}': Is a directory`, 'error');
      return;
    }

    if (!this.sudoMode && target.startsWith('/')) {
      this.terminal.print('rm: Permission denied. Try using sudo.', 'error');
      return;
    }

    this.fs.remove(target, recursive);
  }

  sudo(args) {
    if (args.length === 0) {
      this.terminal.print('sudo: no command specified', 'error');
      return;
    }

    if (!this.sudoMode) {
      this.terminal.input.type = 'password';
      this.terminal.print('[sudo] password for user:');
      this.terminal.onPasswordInput = (password) => {
        if (password === this.sudoPassword) {
          this.sudoMode = true;
          this.terminal.print('Password correct. Sudo access granted.');
          this.terminal.input.type = 'text';
          const command = args.join(' ');
          this.execute(command);
        } else {
          this.terminal.print('Sorry, try again.', 'error');
          this.terminal.input.type = 'text';
        }
        this.terminal.onPasswordInput = null;
      };
    } else {
      const command = args.join(' ');
      this.execute(command);
    }
  }
}