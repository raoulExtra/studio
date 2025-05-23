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
    type: DataTypes.STRING,
    allowNull: false, // 'folder' or 'file'
  },
  parentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'FileItems', // Self-reference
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
FileItem.hasMany(FileItem, { as: 'children', foreignKey: 'parentId' });
FileItem.belongsTo(FileItem, { as: 'parent', foreignKey: 'parentId' });
FileItem.belongsToMany(Tag, { through: FileItemTag, foreignKey: 'fileItemId' });
Tag.belongsToMany(FileItem, { through: FileItemTag, foreignKey: 'tagId' });

const initialTags = ['agent', 'thread', 'snippet'];

// Synchronize the model with the database and add the initial snippet
sequelize.sync()
  .then(async () => {
    console.log('Database and tables created successfully!');

    // Check if the snippet exists
    const existingSnippet = await Snippet.findOne({
      where: {
        content: "console.log('Hello, world!');"
      }
    });

    // If the snippet doesn't exist, create it
    if (!existingSnippet) {
      await Snippet.create({
        content: "console.log('Hello, world!');"
      });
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
    const createdFolders: {[key: string]: any} = {}; // Store created folder instances

    for (const folderName of folderNames) {
        const [folder] = await FileItem.findOrCreate({
            where: { name: folderName, type: 'folder', parentId: coordinatorFolder.id },
            defaults: { name: folderName, type: 'folder', parentId: coordinatorFolder.id }
        });
        createdFolders[folderName] = folder;

        // Link initial tags to their corresponding folders
        const tag = await Tag.findOne({ where: { name: folderName } });
        if (tag) {
            await folder.addTag(tag);
            console.log(`Linked tag "${folderName}" to folder "${folderName}".`);
        }
    }

    // Link the 'Hello, world!' snippet to a FileItem under 'snippets'
    if (existingSnippet) { // Only link if the snippet was found or created
        await FileItem.findOrCreate({
            where: { name: 'hello_world.js', type: 'file', parentId: createdFolders['snippets'].id, snippetId: existingSnippet.id },
            defaults: { name: 'hello_world.js', type: 'file', parentId: createdFolders['snippets'].id, snippetId: existingSnippet.id }
        });
    }
    // Check and add initial tags
    for (const tagName of initialTags) {
      const existingTag = await Tag.findOne({
        where: { name: tagName }
      });

      if (!existingTag) {
        await Tag.create({ name: tagName });
        console.log(`Added tag: ${tagName}`);
      } else {
        console.log(`Tag "${tagName}" already exists.`);
      }
     }

  })
  .catch((error) => {
    console.error('Error creating database and table:', error);
  });

export { sequelize, Snippet, Tag, FileItem, FileItemTag };