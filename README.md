# Chrome-extension
a chrome extenion which tells the meaning of any words present on the webpage when the user double clicks on it or even hovers over the word accorfing to the mode selecetd


## manifest.json


  "version": "1.0",              /*Current version of your extension*/

  "permissions": ["storage", "activeTab"],      //basic chorme apis that are needed to store data and lets the extensioon read the current active tab 

  "host_permissions": ["https://api.dictionaryapi.dev/*"], // allows the permisiion of sending request to this website


  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",         //icon on the webpaeg
      "48": "icons/icon48.png",          //icon on the webstore
      "128": "icons/icon128.png"          //icon on the site file upload
    }
  },


  "content_scripts": [
    {
      "matches": ["<all_urls>"],               //allows working on each website can be made specefic using just one url
      "js": ["content.js"],           
      "css": ["tooltip.css"]


