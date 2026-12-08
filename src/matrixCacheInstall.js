// Side-effect entry: imported first in main.jsx so the cache is in place before any scene object updates.
import { Object3D } from 'three'
import { installMatrixCache } from './matrixCache.js'
installMatrixCache(Object3D)
