
import { Sequelize, DataTypes } from 'sequelize';

// Initialize Sequelize with SQLite
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: 'snippets.db', // This is the path to your SQLite database file
  logging: false, // Set to true to see SQL queries in the console
});

// Define the Snippet model
const Snippet = sequelize.define('Snippet', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
});

// Define the FileItem model
const FileItem = sequelize.define('FileItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  type: {
    type: DataTypes.STRING, // 'folder' or 'file'
    allowNull: false,
  },
  parentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'FileItems', // Self-reference to the FileItems table
      key: 'id',
    },
  },
  snippetId: { // Added snippetId to link to a snippet for content
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'Snippets', // References the Snippets table
      key: 'id',
    },
  },
});

// Define the Tag model
const Tag = sequelize.define('Tag', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
});

// Define the join table for FileItem and Tag (many-to-many)
const FileItemTag = sequelize.define('FileItemTag', {
  fileItemId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'FileItems',
      key: 'id',
    },
  },
  tagId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'Tags',
      key: 'id',
    },
  },
});

// Define associations
FileItem.hasMany(FileItem, { as: 'children', foreignKey: 'parentId', onDelete: 'CASCADE' }); // If a folder is deleted, its children are also deleted.
FileItem.belongsTo(FileItem, { as: 'parent', foreignKey: 'parentId' });

FileItem.belongsToMany(Tag, { through: FileItemTag, foreignKey: 'fileItemId' });
Tag.belongsToMany(FileItem, { through: FileItemTag, foreignKey: 'tagId' });

// Association for FileItem content via Snippet
FileItem.belongsTo(Snippet, { foreignKey: 'snippetId', as: 'associatedSnippet' });
// If a Snippet can belong to multiple FileItems (less common for direct content, but possible)
// Snippet.hasMany(FileItem, { foreignKey: 'snippetId', as: 'fileItems' });
// Or if a Snippet is unique to one FileItem (or a FileItem has one Snippet for its content)
// Snippet.hasOne(FileItem, { foreignKey: 'snippetId', as: 'fileItem' });


const initialTags = ['agent', 'thread', 'snippet'];

// Synchronize the model with the database and add the initial snippet
sequelize.sync() // Consider { alter: true } during development if schema changes frequently
  .then(async () => {
    console.log('Database and tables created/updated successfully!');

    // Check if the snippet exists
    const [helloWorldSnippet, createdHelloWorldSnippet] = await Snippet.findOrCreate({
      where: { content: "console.log('Hello, World!');" },
      defaults: { content: "console.log('Hello, World!');" }
    });

    if (createdHelloWorldSnippet) {
      console.log('Added "Hello, world!" snippet to the database.');
    } else {
      console.log('"Hello, world!" snippet already exists in the database.');
    }

    // Create root 'Coordinator' folder if it doesn't exist
    const [coordinatorFolder] = await FileItem.findOrCreate({
        where: { name: 'Coordinator', type: 'folder', parentId: null },
        defaults: { name: 'Coordinator', type: 'folder', parentId: null }
    });

    // Create top-level folders under 'Coordinator' if they don't exist
    const folderNames = ['agents', 'threads', 'snippets'];
    const createdFolders: {[key: string]: any} = {};

    for (const folderName of folderNames) {
        const [folder] = await FileItem.findOrCreate({
            where: { name: folderName, type: 'folder', parentId: coordinatorFolder.id },
            defaults: { name: folderName, type: 'folder', parentId: coordinatorFolder.id }
        });
        createdFolders[folderName] = folder;

        // Link initial tags to their corresponding folders (if tag exists)
        const tag = await Tag.findOne({ where: { name: folderName.slice(0, -1) } }); // e.g. 'agent' for 'agents'
        if (tag) {
            const existingLink = await FileItemTag.findOne({
              where: { fileItemId: folder.id, tagId: tag.id }
            });
            if (!existingLink) {
              await folder.addTag(tag);
              console.log(`Linked tag "${tag.name}" to folder "${folderName}".`);
            }
        }
    }

    // Link the 'Hello, world!' snippet to a FileItem under 'snippets'
     await FileItem.findOrCreate({
        where: { name: 'hello_world.js', type: 'file', parentId: createdFolders['snippets'].id },
        defaults: { name: 'hello_world.js', type: 'file', parentId: createdFolders['snippets'].id, snippetId: helloWorldSnippet.id }
    });
    console.log('Ensured "hello_world.js" file item exists and is linked to the snippet.');


    // Check and add initial tags
    for (const tagName of initialTags) {
      await Tag.findOrCreate({
        where: { name: tagName },
        defaults: { name: tagName }
      }).then(([tag, created]) => {
        if (created) {
          console.log(`Added tag: ${tagName}`);
        } else {
          console.log(`Tag "${tagName}" already exists.`);
        }
      });
     }

  })
  .catch((error) => {
    console.error('Error creating database and table:', error);
  });

export { sequelize, Snippet, Tag, FileItem, FileItemTag };
