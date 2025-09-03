export class FileSystem {
  constructor() {
    this.root = {
      type: 'dir',
      name: '/',
      children: {
        bin: {
          type: 'dir',
          name: 'bin',
          children: {
            'bash': { type: 'file', name: 'bash', content: '#!/bin/bash\n# Bash shell executable' },
            'ls': { type: 'file', name: 'ls', content: '#!/bin/bash\n# ls command' },
            'cat': { type: 'file', name: 'cat', content: '#!/bin/bash\n# cat command' }
          }
        },
        boot: {
          type: 'dir',
          name: 'boot',
          children: {
            'grub': { type: 'dir', name: 'grub', children: {} },
            'vmlinuz': { type: 'file', name: 'vmlinuz', content: 'Linux kernel image' }
          }
        },
        dev: {
          type: 'dir',
          name: 'dev',
          children: {
            'null': { type: 'file', name: 'null', content: '' },
            'zero': { type: 'file', name: 'zero', content: '' },
            'random': { type: 'file', name: 'random', content: '' }
          }
        },
        etc: {
          type: 'dir',
          name: 'etc',
          children: {
            'passwd': { type: 'file', name: 'passwd', content: 'root:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:Web Terminal User:/home/user:/bin/bash' },
            'hostname': { type: 'file', name: 'hostname', content: 'webterminal' },
            'hosts': { type: 'file', name: 'hosts', content: '127.0.0.1 localhost\n127.0.1.1 webterminal' }
          }
        },
        home: {
          type: 'dir',
          name: 'home',
          children: {
            user: {
              type: 'dir',
              name: 'user',
              children: {
                'Desktop': { type: 'dir', name: 'Desktop', children: {} },
                'Documents': { 
                  type: 'dir', 
                  name: 'Documents', 
                  children: {
                    'hello.txt': {
                      type: 'file',
                      name: 'hello.txt',
                      content: 'Hello, World!'
                    },
                    'readme.md': {
                      type: 'file',
                      name: 'readme.md',
                      content: '# Welcome to WebTerminal\n\nThis is a browser-based terminal with file editing capabilities.\n\nTry these commands:\n- ls\n- cd Documents\n- nano readme.md'
                    }
                  }
                },
                'Downloads': { type: 'dir', name: 'Downloads', children: {} },
                'Music': { type: 'dir', name: 'Music', children: {} },
                'Pictures': { type: 'dir', name: 'Pictures', children: {} },
                'Public': { type: 'dir', name: 'Public', children: {} },
                'Videos': { type: 'dir', name: 'Videos', children: {} },
                '.bashrc': { 
                  type: 'file', 
                  name: '.bashrc', 
                  content: '# ~/.bashrc\n\n# If not running interactively, don\'t do anything\n[ -z "$PS1" ] && return\n\n# don\'t put duplicate lines in the history\nHISTCONTROL=ignoredups:ignorespace'
                }
              }
            }
          }
        },
        lib: {
          type: 'dir',
          name: 'lib',
          children: {}
        },
        media: {
          type: 'dir',
          name: 'media',
          children: {}
        },
        mnt: {
          type: 'dir',
          name: 'mnt',
          children: {}
        },
        opt: {
          type: 'dir',
          name: 'opt',
          children: {}
        },
        proc: {
          type: 'dir',
          name: 'proc',
          children: {
            'cpuinfo': { type: 'file', name: 'cpuinfo', content: 'processor\t: 0\nvendor_id\t: WebTerminal\nmodel name\t: JavaScript Virtual CPU\ncpu MHz\t\t: 3000.000' },
            'meminfo': { type: 'file', name: 'meminfo', content: 'MemTotal:\t8388608 kB\nMemFree:\t4194304 kB\nMemAvailable:\t6291456 kB' }
          }
        },
        root: {
          type: 'dir',
          name: 'root',
          children: {}
        },
        run: {
          type: 'dir',
          name: 'run',
          children: {}
        },
        sbin: {
          type: 'dir',
          name: 'sbin',
          children: {}
        },
        srv: {
          type: 'dir',
          name: 'srv',
          children: {}
        },
        sys: {
          type: 'dir',
          name: 'sys',
          children: {}
        },
        tmp: {
          type: 'dir',
          name: 'tmp',
          children: {}
        },
        usr: {
          type: 'dir',
          name: 'usr',
          children: {
            'bin': { type: 'dir', name: 'bin', children: {} },
            'lib': { type: 'dir', name: 'lib', children: {} },
            'local': { type: 'dir', name: 'local', children: {} },
            'share': { type: 'dir', name: 'share', children: {} }
          }
        },
        var: {
          type: 'dir',
          name: 'var',
          children: {
            'log': { type: 'dir', name: 'log', children: {} },
            'cache': { type: 'dir', name: 'cache', children: {} }
          }
        }
      }
    };
    this.currentPath = ['/'];
  }

  getCurrentDir() {
    let current = this.root;
    for (let i = 1; i < this.currentPath.length; i++) {
      current = current.children[this.currentPath[i]];
    }
    return current;
  }

  getFormattedPath() {
    if (this.currentPath.length === 1) return '/';
    return '/' + this.currentPath.slice(1).join('/');
  }

  resolvePath(path) {
    // Handle absolute paths
    if (path.startsWith('/')) {
      return path.split('/').filter(p => p);
    }
    
    // Handle relative paths
    const parts = path.split('/').filter(p => p);
    let resolvedPath = [...this.currentPath.slice(1)];
    
    for (const part of parts) {
      if (part === '..') {
        if (resolvedPath.length > 0) {
          resolvedPath.pop();
        }
      } else if (part !== '.') {
        resolvedPath.push(part);
      }
    }
    
    return resolvedPath;
  }

  validatePath(pathParts) {
    let current = this.root;
    
    for (const part of pathParts) {
      if (!current.children || !current.children[part] || current.children[part].type !== 'dir') {
        return false;
      }
      current = current.children[part];
    }
    
    return true;
  }

  cd(path) {
    if (!path || path === '/') {
      this.currentPath = ['/'];
      return true;
    }

    // Remove trailing slash if present
    path = path.replace(/\/$/, '');
    
    const resolvedPath = this.resolvePath(path);
    
    if (this.validatePath(resolvedPath)) {
      this.currentPath = ['/', ...resolvedPath];
      return true;
    }
    
    return false;
  }

  ls() {
    const current = this.getCurrentDir();
    return Object.values(current.children || {}).map(item => ({
      name: item.name,
      type: item.type
    }));
  }

  readFile(path) {
    const parts = path.split('/').filter(p => p);
    let current = this.getCurrentDir();

    for (let i = 0; i < parts.length - 1; i++) {
      if (!current.children[parts[i]]) return null;
      current = current.children[parts[i]];
    }

    const file = current.children[parts[parts.length - 1]];
    return file && file.type === 'file' ? file.content : null;
  }

  writeFile(path, content) {
    const parts = path.split('/').filter(p => p);
    let current = this.getCurrentDir();

    for (let i = 0; i < parts.length - 1; i++) {
      if (!current.children[parts[i]]) {
        current.children[parts[i]] = {
          type: 'dir',
          name: parts[i],
          children: {}
        };
      }
      current = current.children[parts[i]];
    }

    const fileName = parts[parts.length - 1];
    current.children[fileName] = {
      type: 'file',
      name: fileName,
      content: content
    };
  }

  exists(path) {
    const parts = path.split('/').filter(p => p);
    let current = path.startsWith('/') ? this.root : this.getCurrentDir();

    for (const part of parts) {
      if (!current.children || !current.children[part]) {
        return false;
      }
      current = current.children[part];
    }

    return true;
  }

  isDirectory(path) {
    const parts = path.split('/').filter(p => p);
    let current = path.startsWith('/') ? this.root : this.getCurrentDir();

    for (const part of parts) {
      if (!current.children || !current.children[part]) {
        return false;
      }
      current = current.children[part];
    }

    return current.type === 'dir';
  }

  remove(path, recursive = false) {
    const parts = path.split('/').filter(p => p);
    const fileName = parts.pop();
    let current = path.startsWith('/') ? this.root : this.getCurrentDir();

    // Navigate to parent directory
    for (const part of parts) {
      if (!current.children || !current.children[part]) {
        return;
      }
      current = current.children[part];
    }

    const target = current.children[fileName];
    if (!target) return;

    if (target.type === 'dir' && !recursive) {
      return;
    }

    delete current.children[fileName];
  }

  move(source, dest) {
    // Get the source file/directory
    const sourceParts = source.split('/').filter(p => p);
    let sourceCurrent = source.startsWith('/') ? this.root : this.getCurrentDir();
    const sourceFileName = sourceParts.pop();

    // Navigate to source parent directory
    for (const part of sourceParts) {
      if (!sourceCurrent.children || !sourceCurrent.children[part]) {
        return false;
      }
      sourceCurrent = sourceCurrent.children[part];
    }

    const sourceItem = sourceCurrent.children[sourceFileName];
    if (!sourceItem) return false;

    // Get the destination
    const destParts = dest.split('/').filter(p => p);
    let destCurrent = dest.startsWith('/') ? this.root : this.getCurrentDir();
    const destFileName = destParts.pop();

    // Navigate to destination parent directory
    for (const part of destParts) {
      if (!destCurrent.children) {
        destCurrent.children = {};
      }
      if (!destCurrent.children[part]) {
        destCurrent.children[part] = {
          type: 'dir',
          name: part,
          children: {}
        };
      }
      destCurrent = destCurrent.children[part];
    }

    // If destination is a directory, move inside it with the same name
    if (destCurrent.children[destFileName] && destCurrent.children[destFileName].type === 'dir') {
      destCurrent = destCurrent.children[destFileName];
      destCurrent.children[sourceFileName] = sourceItem;
    } else {
      // Otherwise, move/rename the file
      destCurrent.children[destFileName || sourceFileName] = sourceItem;
      if (destFileName) {
        sourceItem.name = destFileName;
      }
    }

    // Remove the source
    delete sourceCurrent.children[sourceFileName];
    return true;
  }
}