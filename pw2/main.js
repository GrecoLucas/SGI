import { App } from './src/core/App.js';
import { GuiInterface } from './src/core/GuiInterface.js';

// create the application object
let app = new App()
// initializes the application
app.init()

// create the gui interface object
let gui = new GuiInterface(app)
// set the contents object in the gui interface object
gui.setContents(app.contents)

// we call the gui interface init 
// after contents were created because
// interface elements may control contents items
gui.init();

// main animation loop - calls every 50-60 ms.
app.render()
